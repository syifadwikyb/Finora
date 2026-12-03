const calendarRepository = require("./calendarRepository");

const httpError = (statusCode, message) => {
    const e = new Error(message);
    e.statusCode = statusCode;
    return e;
};

const getMonthlyCalendar = async (userId, yearRaw, monthRaw, workspaceId = null) => {
    const year = Number(yearRaw);
    const month = Number(monthRaw);
    if (!Number.isInteger(year) || year < 2000 || year > 2100) throw httpError(400, "Invalid year");
    if (!Number.isInteger(month) || month < 1 || month > 12) throw httpError(400, "Invalid month");

    const [rows, catRows] = await Promise.all([
        calendarRepository.getDailyTotals(userId, year, month, workspaceId),
        calendarRepository.getCategoryTotals(userId, year, month, workspaceId),
    ]);

    const days = rows.map((r) => ({
        date: r.date,
        income: Number(r.income),
        expense: Number(r.expense),
        count: r.count,
    }));

    const totalIncome = days.reduce((s, d) => s + d.income, 0);
    const totalExpense = days.reduce((s, d) => s + d.expense, 0);

    const categories = { expense: [], income: [] };
    catRows.forEach((r) => {
        const item = { name: r.name, total: Number(r.total) }; // name null = tanpa kategori
        if (r.type === "income") categories.income.push(item);
        else categories.expense.push(item);
    });

    return { year, month, totalIncome, totalExpense, net: totalIncome - totalExpense, days, categories };
};

module.exports = { getMonthlyCalendar };