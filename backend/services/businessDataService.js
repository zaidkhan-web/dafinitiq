const BusinessData = require('../models/BusinessData');

const getAggregatedDataForUser = async (userId) => {
  const data = await BusinessData.find({ userId }).lean();
  const sales = data.filter((d) => d.source === 'sales');
  const finance = data.filter((d) => d.source === 'finance');
  const marketing = data.filter((d) => d.source === 'marketing');

  const aggregate = (arr, dataType) => {
    return arr
      .filter((d) => d.dataType === dataType)
      .reduce((acc, d) => acc + (d.value || 0), 0);
  };

  const summary = {
    sales: {
      revenue: aggregate(sales, 'revenue'),
      transactions: aggregate(sales, 'transactions'),
      customers: aggregate(sales, 'customers'),
    },
    finance: {
      revenue: aggregate(finance, 'revenue'),
      expenses: aggregate(finance, 'expenses'),
    },
    marketing: {
      adSpend: aggregate(marketing, 'adSpend'),
      campaigns: aggregate(marketing, 'campaigns'),
    },
  };

  return { raw: data, summary };
};

module.exports = { getAggregatedDataForUser };
