const express = require("express");
const { getMessaging } = require("firebase-admin/messaging");
require("../config/firebaseAdmin");
const pool = require("../config/db");

const router = express.Router();

const formatRupiah = (n) => `Rp ${Number(n || 0).toLocaleString("id-ID")}`;

// Ekstrak nominal, merchant/judul, dan tipe transaksi dari isi email notifikasi bank/e-wallet
function parseTransactionEmail({ subject = "", text = "", html = "" }) {
  const plainHtml = String(html).replace(/<[^>]+>/g, " ");
  const content = `${subject}\n${text || plainHtml}`.replace(/\s+/g, " ").trim();

  // Cari nominal Rupiah (misal: Rp 25.000, Rp25.000, IDR 25,000, Rp 25.000,00)
  const amountMatch = content.match(/(?:Rp\.?|IDR)\s*([\d.,]+)/i);
  let amount = 0;
  if (amountMatch) {
    let raw = amountMatch[1].replace(/,00$|\.00$/g, "");
    raw = raw.replace(/[.,]/g, "");
    amount = Number(raw) || 0;
  }

  // Deteksi tipe transaksi
  const isIncome = /masuk|terima|kredit|transfer masuk|top\s?up berhasil|refund|cashback/i.test(content);
  const type = isIncome ? "income" : "expense";

  // Cari nama merchant/tujuan dari pola umum notifikasi bank/e-wallet
  let title = "";
  const merchantMatch =
    content.match(/(?:ke|di|at|merchant|penerima|kepada)\s+([A-Za-z0-9 &.'-]{2,40}?)(?:\s+(?:sebesar|sejumlah|senilai|Rp|IDR|pada|tanggal|via|berhasil|telah|no\.?|\.|,)|$)/i);
  if (merchantMatch && merchantMatch[1]) {
    title = merchantMatch[1].trim();
  } else if (subject) {
    title = String(subject).trim().slice(0, 40);
  } else {
    title = type === "income" ? "Pemasukan" : "Pengeluaran";
  }

  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  const date = today.toISOString().slice(0, 10);

  return { amount, title, type, date };
}

// Ambil user_id dari alamat penerima inbound (misal: u_<uid>@inbound.domain.com atau <uid>@...)
function extractUserIdFromTo(toField) {
  const list = Array.isArray(toField) ? toField : [toField].filter(Boolean);
  for (const addr of list) {
    const email = String(addr).replace(/.*<|>.*$/g, "").trim();
    const local = email.split("@")[0] || "";
    if (local.startsWith("u_")) return local.slice(2);
    if (local.length >= 20) return local;
  }
  return null;
}

// Endpoint webhook dari Resend Inbound (didaftarkan sebelum authMiddleware)
router.post("/email", async (req, res) => {
  const expectedSecret = process.env.INBOUND_WEBHOOK_SECRET;
  if (expectedSecret) {
    const provided = req.get("x-inbound-secret") || req.query.secret || "";
    if (provided !== expectedSecret) {
      return res.status(401).json({ success: false, message: "Invalid webhook secret" });
    }
  }

  try {
    // Mendukung payload langsung maupun dibungkus dalam { data: ... } (format webhook Resend)
    const payload = req.body?.data || req.body || {};
    const to = [
      ...[].concat(payload.received_for || []),
      ...[].concat(payload.to || payload.recipient || []),
    ];
    const subject = payload.subject || "";
    const text = payload.text || "";
    const html = payload.html || "";

    const parsed = parseTransactionEmail({ subject, text, html });
    if (!parsed.amount || parsed.amount <= 0) {
      return res.status(200).json({
        success: true,
        skipped: true,
        message: "Nominal tidak ditemukan di email, dilewati.",
      });
    }

    const userId = extractUserIdFromTo(to) || payload.user_id || req.query.userId;
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "user_id tidak dapat ditentukan dari alamat penerima.",
      });
    }

    const { rows: devices } = await pool.query(
      `SELECT fid, lang FROM push_devices WHERE user_id = $1`,
      [userId]
    );

    if (devices.length === 0) {
      return res.status(200).json({
        success: true,
        sent: 0,
        message: "User belum mengaktifkan notifikasi perangkat.",
        parsed,
      });
    }

    const params = new URLSearchParams({
      addTx: "1",
      type: parsed.type,
      amount: String(parsed.amount),
      title: parsed.title,
      date: parsed.date,
    });
    const url = `/?${params.toString()}`;

    const messages = devices.map(({ fid, lang }) => {
      const isEn = lang === "en";
      const label =
        parsed.type === "income"
          ? isEn ? "Income" : "Pemasukan"
          : isEn ? "Expense" : "Pengeluaran";
      return {
        token: fid,
        data: {
          title: `Finora · ${label} ${formatRupiah(parsed.amount)}`,
          body: isEn
            ? `${parsed.title}. Tap to choose category.`
            : `${parsed.title}. Ketuk untuk pilih kategori.`,
          record: isEn ? "Detail" : "Detail",
          later: isEn ? "Cancel" : "Batal",
          tag: `inbound-${Date.now()}`,
          url,
        },
        webpush: { headers: { Urgency: "high", TTL: "14400" } },
      };
    });

    const result = await getMessaging().sendEach(messages);

    // Bersihkan token perangkat yang sudah tidak aktif
    const dead = devices
      .filter((_, idx) => result.responses[idx]?.error?.code?.endsWith("not-registered"))
      .map((d) => d.fid);
    if (dead.length > 0) {
      await pool.query("DELETE FROM push_devices WHERE fid = ANY($1)", [dead]);
    }

    return res.status(200).json({
      success: true,
      sent: result.successCount,
      failed: result.failureCount,
      parsed,
    });
  } catch (err) {
    console.error("[INBOUND EMAIL ERROR]", err.message);
    return res.status(500).json({ success: false, message: "Gagal memproses email inbound" });
  }
});

module.exports = router;
