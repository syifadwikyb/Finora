const pool = require("../config/db");

module.exports = async (req, res, next) => {
    const uid = req.auth?.uid;
    const requested = req.headers["x-workspace-id"];

    try {
        if (!uid) {
            if (requested) return res.status(401).json({ success: false, message: "Unauthorized" });
            return next(); // mode transisi
        }

        const id = requested ||
            (await pool.query("SELECT personal_workspace_id($1) AS id", [uid])).rows[0].id;

        const { rows } = await pool.query(
            "SELECT role FROM workspace_members WHERE workspace_id = $1 AND user_id = $2",
            [id, uid]
        );
        if (!rows.length) return res.status(403).json({ success: false, message: "Forbidden" });

        req.workspace = { id, role: rows[0].role };
        next();
    } catch (error) {
        console.error("[WORKSPACE]", error.message);
        res.status(500).json({ success: false, message: "Workspace check failed" });
    }
};