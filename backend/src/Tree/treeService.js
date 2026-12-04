const treeRepository = require("./treeRepository");

const httpError = (statusCode, message) => {
    const e = new Error(message);
    e.statusCode = statusCode;
    return e;
};
const pad = (n) => String(n).padStart(2, "0");

const getTree = async (userId, scopeRaw, yearRaw, monthRaw, workspaceId = null) => {
    const scope = ["month", "year", "all"].includes(scopeRaw) ? scopeRaw : "month";
    const year = Number(yearRaw);
    const month = Number(monthRaw);
    let start = null;
    let end = null;

    if (scope !== "all") {
        if (!Number.isInteger(year) || year < 2000 || year > 2100) throw httpError(400, "Invalid year");
    }
    if (scope === "month") {
        if (!Number.isInteger(month) || month < 1 || month > 12) throw httpError(400, "Invalid month");
        start = `${year}-${pad(month)}-01`;
        end = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10); // awal bulan berikutnya
    } else if (scope === "year") {
        start = `${year}-01-01`;
        end = `${year + 1}-01-01`;
    }

    const r = await treeRepository.getTotals(userId, start, end, workspaceId);
    const income = Number(r.income);
    const expense = Number(r.expense);

    return {
        scope,
        year: scope === "all" ? null : year,
        month: scope === "month" ? month : null,
        income,
        expense,
        net: income - expense,
        incomeCount: r.income_count,
        expenseCount: r.expense_count,
    };
};

module.exports = { getTree };