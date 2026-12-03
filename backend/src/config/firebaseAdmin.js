const { initializeApp, getApps, cert } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");

let ready = false;

try {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (raw) {
        const account = JSON.parse(raw);
        if (account.private_key) account.private_key = account.private_key.replace(/\\n/g, "\n");
        if (!getApps().length) initializeApp({ credential: cert(account) });
        ready = true;
        console.log("[AUTH] Firebase Admin siap.");
    } else {
        console.warn("[AUTH] FIREBASE_SERVICE_ACCOUNT belum diisi, token tidak bisa diverifikasi.");
    }
} catch (err) {
    console.error("[AUTH] Gagal memuat service account:", err.message);
}

module.exports = { getAuth, isReady: () => ready };