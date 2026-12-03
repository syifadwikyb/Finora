const { getAuth, isReady } = require("../config/firebaseAdmin");

const ENFORCE = () => process.env.AUTH_ENFORCE === "true";
console.log("[AUTH] AUTH_ENFORCE terbaca:", JSON.stringify(process.env.AUTH_ENFORCE));

const deny = (res, status, message) => res.status(status).json({ success: false, message });

const authMiddleware = async (req, res, next) => {
    if (req.method === "OPTIONS") return next();

    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;

    let uid = null;
    if (token && isReady()) {
        try {
            uid = (await getAuth().verifyIdToken(token)).uid;
        } catch (err) {
            console.warn(`[AUTH] Token tidak valid (${req.method} ${req.originalUrl}): ${err.code || err.message}`);
        }
    }

    const claimed = req.query.userId || (req.body && req.body.user_id) || null;

    if (!uid) {
        if (ENFORCE()) return deny(res, 401, "Unauthorized");
        console.warn(`[AUTH] Tanpa token terverifikasi (${req.method} ${req.originalUrl}), diteruskan (mode transisi).`);
        return next();
    }

    if (claimed && claimed !== uid) {
        console.warn(`[AUTH] userId klaim tidak cocok dengan token (${req.method} ${req.originalUrl}).`);
        if (ENFORCE()) return deny(res, 403, "Forbidden");
    }

    // Paksa semua controller memakai uid dari token, tanpa mengubah controller
    Object.defineProperty(req, "query", {
        value: { ...req.query, userId: uid },
        writable: true,
        configurable: true,
    });
    if (req.body && typeof req.body === "object") req.body.user_id = uid;

    req.auth = { uid };
    next();
};

module.exports = authMiddleware;