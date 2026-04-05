const FinancialRecord = require('../models/FinancialRecord');

// GET /api/dashboard/summary
const getSummary = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;

    const dateFilter = {};
    if (startDate) dateFilter.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      dateFilter.$lte = end;
    }

    const matchStage = { isDeleted: false };
    if (Object.keys(dateFilter).length) matchStage.date = dateFilter;

    const [summary] = await FinancialRecord.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalIncome: {
            $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] },
          },
          totalExpenses: {
            $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] },
          },
          totalRecords: { $sum: 1 },
        },
      },
      {
        $addFields: {
          netBalance: { $subtract: ['$totalIncome', '$totalExpenses'] },
        },
      },
      { $project: { _id: 0 } },
    ]);

    res.json({
      success: true,
      summary: summary || { totalIncome: 0, totalExpenses: 0, netBalance: 0, totalRecords: 0 },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/dashboard/category-breakdown
const getCategoryBreakdown = async (req, res, next) => {
  try {
    const { type, startDate, endDate } = req.query;

    const matchStage = { isDeleted: false };
    if (type) matchStage.type = type;
    if (startDate || endDate) {
      matchStage.date = {};
      if (startDate) matchStage.date.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        matchStage.date.$lte = end;
      }
    }

    const breakdown = await FinancialRecord.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: { category: '$category', type: '$type' },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          category: '$_id.category',
          type: '$_id.type',
          total: 1,
          count: 1,
        },
      },
      { $sort: { total: -1 } },
    ]);

    res.json({ success: true, breakdown });
  } catch (error) {
    next(error);
  }
};

// GET /api/dashboard/monthly-trends
const getMonthlyTrends = async (req, res, next) => {
  try {
    const { year } = req.query;
    const targetYear = year ? parseInt(year) : new Date().getFullYear();

    const trends = await FinancialRecord.aggregate([
      {
        $match: {
          isDeleted: false,
          date: {
            $gte: new Date(`${targetYear}-01-01`),
            $lte: new Date(`${targetYear}-12-31T23:59:59.999Z`),
          },
        },
      },
      {
        $group: {
          _id: { month: { $month: '$date' }, type: '$type' },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          month: '$_id.month',
          type: '$_id.type',
          total: 1,
          count: 1,
        },
      },
      { $sort: { month: 1 } },
    ]);

    // Build a complete 12-month structure
    const months = Array.from({ length: 12 }, (_, i) => {
      const month = i + 1;
      const income = trends.find((t) => t.month === month && t.type === 'income');
      const expense = trends.find((t) => t.month === month && t.type === 'expense');
      return {
        month,
        monthName: new Date(targetYear, i, 1).toLocaleString('default', { month: 'long' }),
        income: income ? income.total : 0,
        expenses: expense ? expense.total : 0,
        net: (income ? income.total : 0) - (expense ? expense.total : 0),
      };
    });

    res.json({ success: true, year: targetYear, trends: months });
  } catch (error) {
    next(error);
  }
};

// GET /api/dashboard/weekly-trends
const getWeeklyTrends = async (req, res, next) => {
  try {
    const trends = await FinancialRecord.aggregate([
      {
        $match: {
          isDeleted: false,
          date: {
            $gte: new Date(new Date().setDate(new Date().getDate() - 84)), // last 12 weeks
          },
        },
      },
      {
        $group: {
          _id: {
            week: { $isoWeek: '$date' },
            year: { $isoWeekYear: '$date' },
            type: '$type',
          },
          total: { $sum: '$amount' },
        },
      },
      {
        $project: {
          _id: 0,
          week: '$_id.week',
          year: '$_id.year',
          type: '$_id.type',
          total: 1,
        },
      },
      { $sort: { year: 1, week: 1 } },
    ]);

    res.json({ success: true, trends });
  } catch (error) {
    next(error);
  }
};

// GET /api/dashboard/recent-activity
const getRecentActivity = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 10;

    const records = await FinancialRecord.find()
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 })
      .limit(limit);

    res.json({ success: true, records });
  } catch (error) {
    next(error);
  }
};

module.exports = { getSummary, getCategoryBreakdown, getMonthlyTrends, getWeeklyTrends, getRecentActivity };
