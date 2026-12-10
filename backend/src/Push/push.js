const express = require("express");
const { getMessaging } = require("firebase-admin/messaging");
require("../config/firebaseAdmin");
const pool = require("../config/db");

const router = express.Router();

const MESSAGES = {
    id: {
        title: "Finn nungguin, nih 👋",
        body: "Sudah catat pengeluaran hari ini? Cuma 1 menit kok!",
        record: "✍️ Catat sekarang",
        later: "Nanti",
    },
    en: {
        title: "Finn is waiting 👋",
        body: "Logged today's expenses yet? It only takes a minute!",
        record: "✍️ Record now",
        later: "Later",
    },
};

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
    const { rows } = await pool.query("SELECT fid, lang FROM push_devices");
    console.log(`[PUSH] perangkat terdaftar: ${rows.length}`);

    for (let i = 0; i < rows.length; i += 500) {
        const batch = rows.slice(i, i + 500);
        const result = await getMessaging().sendEach(
            batch.map(({ fid, lang }) => ({
                fid,
                data: { ...(MESSAGES[lang] || MESSAGES.id), url: "/" },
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