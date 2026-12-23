const express = require("express");
const pool = require("../config/db");

const router = express.Router();

let schemaReady = false;
const ensureSchema = async () => {
  if (schemaReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS user_profiles (
      user_id text PRIMARY KEY,
      username text,
      photo_url text,
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS photo_url text;
  `);
  schemaReady = true;
};

const ALLOWED_DATA_URL_RE = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/;
const MAX_BYTES = 2 * 1024 * 1024; // 2 MB

router.get("/", async (req, res) => {
  const userId = req.auth?.uid || req.query.userId;
  if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });

  try {
    await ensureSchema();
    const { rows } = await pool.query(
      `SELECT user_id, username, photo_url FROM user_profiles WHERE user_id = $1`,
      [userId]
    );
    res.json({ success: true, data: rows[0] || { user_id: userId, username: null, photo_url: null } });
  } catch (err) {
    console.error("[PROFILE GET]", err.message);
    res.status(500).json({ success: false, message: "Failed to load profile" });
  }
});

router.put("/photo", async (req, res) => {
  const userId = req.auth?.uid || req.body?.user_id;
  if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });

  const photoUrl = req.body?.photo_url ? String(req.body.photo_url).trim() : "";

  if (photoUrl) {
    const match = photoUrl.match(ALLOWED_DATA_URL_RE);
    if (!match) {
      return res.status(400).json({
        success: false,
        message: "Format gambar tidak valid. Hanya JPEG, PNG, atau WebP yang diizinkan.",
      });
    }
    const byteLength = Buffer.byteLength(match[2], "base64");
    if (byteLength > MAX_BYTES) {
      return res.status(400).json({
        success: false,
        message: "Ukuran gambar maksimal 2 MB.",
      });
    }
  }

  try {
    await ensureSchema();
    await pool.query(
      `INSERT INTO user_profiles (user_id, photo_url, updated_at)
       VALUES ($1, $2, NOW())
       ON CONFLICT (user_id)
       DO UPDATE SET photo_url = $2, updated_at = NOW()`,
      [userId, photoUrl || null]
    );
    res.json({ success: true, data: { photo_url: photoUrl || null } });
  } catch (err) {
    console.error("[PROFILE PHOTO]", err.message);
    res.status(500).json({ success: false, message: "Failed to save profile photo" });
  }
});

module.exports = router;
