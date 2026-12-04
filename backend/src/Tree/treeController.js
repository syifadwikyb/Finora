const treeService = require("./treeService");

const getTree = async (req, res) => {
    try {
        const userId = req.query.userId;
        if (!userId) return res.status(400).json({ success: false, message: "User ID is required" });

        const now = new Date();
        const data = await treeService.getTree(
            userId,
            req.query.scope,
            req.query.year || now.getFullYear(),
            req.query.month || now.getMonth() + 1,
            req.workspace?.id
        );
        res.status(200).json({ success: true, message: "Tree fetched successfully", data });
    } catch (error) {
        console.error("[ERROR]", error.message);
        res.status(error.statusCode || 500).json({ success: false, message: error.message || "Failed to fetch tree" });
    }
};

module.exports = { getTree };