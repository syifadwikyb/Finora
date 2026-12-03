const calendarService = require("./calendarService");

const getMonthlyCalendar = async (req, res) => {
    try {
        const userId = req.query.userId;
        if (!userId) {
            return res.status(400).json({ success: false, message: "User ID is required" });
        }

        const now = new Date();
        const year = req.query.year || now.getFullYear();
        const month = req.query.month || now.getMonth() + 1;

        const data = await calendarService.getMonthlyCalendar(userId, year, month, req.workspace?.id);
        res.status(200).json({
            success: true,
            message: "Calendar fetched successfully",
            data,
        });
    } catch (error) {
        console.error("[ERROR]", error.message);
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Failed to fetch calendar",
        });
    }
};

module.exports = { getMonthlyCalendar };