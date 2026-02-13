require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const BusinessData = require('../models/BusinessData');
const Insight = require('../models/Insight');
const Recommendation = require('../models/Recommendation');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/aiBusiness';

const seedData = async () => {
  await mongoose.connect(MONGODB_URI);

  let admin = await User.findOne({ email: 'admin@aibusiness.com' });
  if (!admin) {
    admin = await User.create({
      name: 'Admin',
      email: 'admin@aibusiness.com',
      password: 'admin1234',
      businessName: 'Admin',
      role: 'admin',
      subscriptionTier: 'premium',
    });
    console.log('Created admin: admin@aibusiness.com / admin1234');
  }

  let user = await User.findOne({ email: 'demo@aibusiness.com' });
  if (!user) {
    user = await User.create({
      name: 'Demo User',
      email: 'demo@aibusiness.com',
      password: 'demo1234',
      businessName: 'Demo Business Co',
      subscriptionTier: 'premium',
    });
    console.log('Created demo user: demo@aibusiness.com / demo1234');
  }

  const userId = user._id;

  const monthlyRevenue = [4200, 3900, 7000, 6700, 5000, 4500, 7800, 3000, 12000, 4300, 8800, 11000];
  const salesData = [
    ...monthlyRevenue.map((v, i) => ({
      userId,
      source: 'sales',
      dataType: 'revenue',
      period: `2024-${String(i + 1).padStart(2, '0')}`,
      value: v,
    })),
    { userId, source: 'sales', dataType: 'transactions', period: '2024-01', value: 320 },
    { userId, source: 'sales', dataType: 'transactions', period: '2024-02', value: 410 },
    { userId, source: 'sales', dataType: 'transactions', period: '2024-03', value: 280 },
    { userId, source: 'sales', dataType: 'transactions', period: '2024-04', value: 390 },
    { userId, source: 'sales', dataType: 'customers', period: '2024-01', value: 180 },
    { userId, source: 'sales', dataType: 'customers', period: '2024-02', value: 220 },
    { userId, source: 'sales', dataType: 'customers', period: '2024-03', value: 165 },
    { userId, source: 'sales', dataType: 'customers', period: '2024-04', value: 245 },
  ];

  const financeData = [
    ...monthlyRevenue.map((v, i) => ({
      userId,
      source: 'finance',
      dataType: 'revenue',
      period: `2024-${String(i + 1).padStart(2, '0')}`,
      value: v,
    })),
    { userId, source: 'finance', dataType: 'expenses', period: '2024-01', value: 2800 },
    { userId, source: 'finance', dataType: 'expenses', period: '2024-02', value: 3100 },
    { userId, source: 'finance', dataType: 'expenses', period: '2024-03', value: 2500 },
    { userId, source: 'finance', dataType: 'expenses', period: '2024-04', value: 3500 },
  ];

  const marketingData = [
    { userId, source: 'marketing', dataType: 'adSpend', period: '2024-01', value: 5000 },
    { userId, source: 'marketing', dataType: 'adSpend', period: '2024-02', value: 7200 },
    { userId, source: 'marketing', dataType: 'adSpend', period: '2024-03', value: 3500 },
    { userId, source: 'marketing', dataType: 'adSpend', period: '2024-04', value: 8100 },
  ];

  await BusinessData.deleteMany({ userId });
  await BusinessData.insertMany([...salesData, ...financeData, ...marketingData]);
  console.log('Seeded business data');

  await Insight.deleteMany({ userId });
  await Insight.insertMany([
    {
      userId,
      title: 'Revenue Drop in March',
      description: 'Revenue decreased by 27% compared to February. Lower ad spend and fewer transactions contributed to this decline.',
      type: 'anomaly',
      category: 'sales',
      severity: 'high',
      dataPoints: [{ period: '2024-03', change: -27 }],
    },
    {
      userId,
      title: 'April Recovery Trend',
      description: 'April shows strong recovery with revenue up 60% from March. Increased ad spend and customer acquisition are driving growth.',
      type: 'trend',
      category: 'sales',
      severity: 'low',
      dataPoints: [{ period: '2024-04', change: 60 }],
    },
    {
      userId,
      title: 'Expense Spike in April',
      description: 'Expenses increased by 40% in April. Review operating costs and consider reallocating budget for sustained profitability.',
      type: 'warning',
      category: 'finance',
      severity: 'medium',
      dataPoints: [{ period: '2024-04', value: 35000 }],
    },
  ]);
  console.log('Seeded insights');

  await Recommendation.deleteMany({ userId });
  await Recommendation.insertMany([
    {
      userId,
      title: 'Optimize Ad Spend Allocation',
      description: 'Consider reallocating ad budget toward channels that showed higher ROI in April.',
      actionType: 'advertising',
      priority: 'high',
      reason: 'April ad spend increased significantly with strong returns. Scaling proven channels could boost growth.',
    },
    {
      userId,
      title: 'Review Operating Expenses',
      description: 'April expenses grew faster than revenue. Identify cost-saving opportunities in non-essential areas.',
      actionType: 'expenses',
      priority: 'medium',
      reason: 'Expense-to-revenue ratio increased in April, impacting margins.',
    },
    {
      userId,
      title: 'Customer Retention Focus',
      description: 'March saw a dip in repeat customers. Implement a loyalty program or follow-up campaign.',
      actionType: 'operations',
      priority: 'medium',
      reason: 'Customer count dropped in March; retention initiatives can stabilize revenue.',
    },
  ]);
  console.log('Seeded recommendations');

  await mongoose.disconnect();
  console.log('Seed complete.');
};

seedData().catch((err) => {
  console.error(err);
  process.exit(1);
});
