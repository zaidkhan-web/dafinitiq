const { getAggregatedDataForUser } = require('../services/businessDataService');
const Insight = require('../models/Insight');
const Recommendation = require('../models/Recommendation');

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

exports.getOverview = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { raw, summary } = await getAggregatedDataForUser(userId);
    const [insightsCount, unreadInsights, recommendationsCount, unadoptedRecs] = await Promise.all([
      Insight.countDocuments({ userId }),
      Insight.countDocuments({ userId, isRead: false }),
      Recommendation.countDocuments({ userId }),
      Recommendation.countDocuments({ userId, isAdopted: false }),
    ]);

    // Chart data: monthly earnings (sales revenue by period) + source breakdown (pie)
    const revenueByPeriod = {};
    raw.forEach((d) => {
      if (d.source === 'sales' && d.dataType === 'revenue') {
        revenueByPeriod[d.period] = (revenueByPeriod[d.period] || 0) + (d.value || 0);
      }
    });
    const monthlyEarnings = Object.entries(revenueByPeriod)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([period, earning]) => {
        const [y, m] = period.split('-');
        const monthName = MONTH_NAMES[parseInt(m, 10) - 1] || period;
        return { month: monthName, earning, period };
      });

    const salesTotal = raw.filter((d) => d.source === 'sales').reduce((acc, d) => acc + (d.value || 0), 0);
    const financeTotal = raw.filter((d) => d.source === 'finance').reduce((acc, d) => acc + (d.value || 0), 0);
    const marketingTotal = raw.filter((d) => d.source === 'marketing').reduce((acc, d) => acc + (d.value || 0), 0);
    const sourceBreakdown = [
      { name: 'Sales', value: salesTotal, color: '#ec4899' },
      { name: 'Finance', value: financeTotal, color: '#3b82f6' },
      { name: 'Marketing', value: marketingTotal, color: '#f59e0b' },
    ].filter((s) => s.value > 0);

    res.json({
      success: true,
      data: {
        summary,
        counts: {
          insights: insightsCount,
          unreadInsights,
          recommendations: recommendationsCount,
          unadoptedRecommendations: unadoptedRecs,
        },
        chartData: { monthlyEarnings, sourceBreakdown },
      },
    });
  } catch (error) {
    next(error);
  }
};
