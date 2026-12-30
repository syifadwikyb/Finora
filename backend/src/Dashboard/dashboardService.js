const dashboardRepository = require("./dashboardRepository");

const getDashboardData = async (userId) => {
  const [totals, rawExpenseOverview, recentTransactions, recentTransfers, accountsSummary, monthlySummary, monthlyExpenseRows] = await Promise.all([
    dashboardRepository.getTotalsAndCount(userId),
    dashboardRepository.getExpenseOverviewGrouped(userId),
    dashboardRepository.getRecentTransactions(userId, 5),
    dashboardRepository.getRecentTransfers(userId, 5),
    dashboardRepository.getAccountsSummary(userId),
    dashboardRepository.getMonthlySummary(userId, 5),
    dashboardRepository.getMonthlyExpenseOverview(userId, 5),
  ]);

  const totalIncome = Number(totals.total_income) || 0;
  const totalExpense = Number(totals.total_expense) || 0;
  const balance = totalIncome - totalExpense;
  const totalTransactions = Number(totals.total_transactions) || 0;

  const expenseOverview = rawExpenseOverview.map((item) => {
    const totalAmount = Number(item.totalAmount) || 0;
    const percentage = totalExpense > 0 ? Math.round((totalAmount / totalExpense) * 100) : 0;
    return {
      categoryName: item.categoryName,
      totalAmount,
      percentage,
    };
  });

  const expenseOverviewByMonth = {};
  for (const m of monthlySummary) {
    const rows = monthlyExpenseRows.filter((r) => r.month === m.month);
    expenseOverviewByMonth[m.month] = rows.map((item) => {
      const totalAmount = Number(item.totalAmount) || 0;
      const percentage = m.expense > 0 ? Math.round((totalAmount / m.expense) * 100) : 0;
      return {
        categoryName: item.categoryName,
        totalAmount,
        percentage,
      };
    });
  }

  return {
    totalIncome,
    totalExpense,
    balance,
    totalTransactions,
    recentTransactions,
    recentTransfers,
    expenseOverview,
    expenseOverviewByMonth,
    accountsSummary,
    monthlySummary,
  };
};

module.exports = {
  getDashboardData,
};
