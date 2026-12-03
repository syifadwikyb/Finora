const admin = require("firebase-admin");

let ready = false;

try {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (raw) {
        const cred = JSON.parse(raw);
        if (cred.private_key) cred.private_key = cred.private_key.replace(/\\n/g, "\n");
        if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(cred) });
        ready = true;
    } else {
        console.warn("[AUTH] FIREBASE_SERVICE_ACCOUNT belum diisi, token tidak bisa diverifikasi.");
    }
} catch (err) {
    console.error("[AUTH] Gagal memuat service account:", err.message);
}

module.exports = { admin, isReady: () => ready };