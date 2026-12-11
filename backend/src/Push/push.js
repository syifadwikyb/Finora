const express = require("express");
const { getMessaging } = require("firebase-admin/messaging");
require("../config/firebaseAdmin");
const pool = require("../config/db");

const router = express.Router();

const MESSAGES = {
    id: [
        ["Finn nungguin, nih 👋", "Sudah catat pengeluaran hari ini? Cuma 1 menit kok!"],
        ["Cek dompet dulu yuk 👛", "Ke mana saja uangmu hari ini?"],
        ["Jangan sampai lupa 🧾", "Jajan kecil juga dihitung, lho."],
        ["Pohon keuanganmu menunggu 🌳", "Catat transaksi hari ini, lalu lihat kabarnya."],
        ["Sebelum rebahan 🌙", "Catat dulu pengeluaranmu, biar tidurnya tenang."],
    ],
    en: [
        ["Finn is waiting 👋", "Logged today's expenses yet? It only takes a minute!"],
        ["Wallet check 👛", "Where did your money go today?"],
        ["Don't forget 🧾", "Small snacks count too."],
        ["Your money tree is waiting 🌳", "Record today's transactions and see how it's doing."],
        ["Before you relax 🌙", "Log your spending first, then rest easy."],
    ],
};

const BUTTONS = {
    id: { record: "✍️ Catat sekarang", later: "Nanti" },
    en: { record: "✍️ Record now", later: "Later" },
};

function buildMessage(lang, name) {
    const l = MESSAGES[lang] ? lang : "id";
    const day = Math.floor((Date.now() + 7 * 3600e3) / 86400e3); // hari versi WIB
    const [title, body] = MESSAGES[l][day % MESSAGES[l].length];
    const hello = name ? `${l === "en" ? "Hi" : "Hai"} ${name}! ` : "";
    return { title, body: hello + body, ...BUTTONS[l], url: "/" };
}

router.post("/device", async (req, res) => {
    const fid = String(req.body?.fid || "");
    if (!req.auth || !fid) return res.status(400).json({ message: "fid wajib diisi" });
    const lang = req.get("x-lang") === "en" ? "en" : "id";
    try {
        await pool.query(
            `INSERT INTO push_devices (fid, user_id, lang) VALUES ($1, $2, $3)
             ON CONFLICT (fid) DO UPDATE SET user_id = $2, lang = $3`,
            [fid, req.auth.uid, lang]
        );
        res.json({ success: true });
    } catch (err) {
        console.error("[PUSH]", err.message);
        res.status(500).json({ message: "Gagal menyimpan perangkat" });
    }
});

router.delete("/device", async (req, res) => {
    if (!req.auth) return res.status(401).json({ message: "Belum login" });
    try {
        await pool.query("DELETE FROM push_devices WHERE fid = $1 AND user_id = $2", [
            String(req.body?.fid || ""),
            req.auth.uid,
        ]);
        res.json({ success: true });
    } catch (err) {
        console.error("[PUSH]", err.message);
        res.status(500).json({ message: "Gagal menghapus perangkat" });
    }
});

async function sendReminders() {
    const { rows } = await pool.query(
        `SELECT d.fid, d.lang, p.username
     FROM push_devices d
     LEFT JOIN user_profiles p ON p.user_id = d.user_id`
    );
    console.log(`[PUSH] perangkat terdaftar: ${rows.length}`);

    for (let i = 0; i < rows.length; i += 500) {
        const batch = rows.slice(i, i + 500);
        const result = await getMessaging().sendEach(
            batch.map(({ fid, lang, username }) => ({
                fid,
                data: buildMessage(lang, username),
                webpush: { headers: { Urgency: "high", TTL: "14400" } },
            }))
        );

        result.responses.forEach((r) => {
            if (r.error) console.error("[PUSH] gagal:", r.error.code, r.error.message);
        });

        const dead = batch
            .filter((_, n) => result.responses[n].error?.code?.endsWith("not-registered"))
            .map((d) => d.fid);
        if (dead.length) {
            await pool.query("DELETE FROM push_devices WHERE fid = ANY($1)", [dead]);
        }
        console.log(`[PUSH] terkirim ${result.successCount}, gagal ${result.failureCount}`);
    }
}

module.exports = { router, sendReminders };