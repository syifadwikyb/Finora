const pool = require("./db");

module.exports = async (rows) => {
    const ids = [...new Set(rows.map((r) => r.user_id).filter(Boolean))];
    const result = await pool.query(
        "SELECT user_id, username FROM user_profiles WHERE user_id = ANY($1)",
        [ids]
    );
    const names = new Map(result.rows.map((p) => [p.user_id, p.username]));
    return rows.map((r) => ({ ...r, user_name: names.get(r.user_id) || null }));
};