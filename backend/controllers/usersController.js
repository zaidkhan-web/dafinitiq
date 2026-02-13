const User = require('../models/User');
const Query = require('../models/Query');

exports.listUsers = async (req, res, next) => {
  try {
    const users = await User.find()
      .select('-password')
      .sort({ createdAt: -1 })
      .lean();

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const userIds = users.map((u) => u._id);
    const queryCounts = await Query.aggregate([
      { $match: { userId: { $in: userIds }, createdAt: { $gte: startOfMonth } } },
      { $group: { _id: '$userId', count: { $sum: 1 } } },
    ]);
    const countMap = Object.fromEntries(queryCounts.map((q) => [q._id.toString(), q.count]));

    const usersWithUsage = users.map((u) => ({
      ...u,
      promptsThisMonth: countMap[u._id.toString()] ?? 0,
    }));

    res.json({ success: true, users: usersWithUsage });
  } catch (error) {
    next(error);
  }
};

exports.updateSubscription = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { subscriptionTier } = req.body;

    if (!['free', 'premium'].includes(subscriptionTier)) {
      return res.status(400).json({ success: false, message: 'subscriptionTier must be "free" or "premium"' });
    }

    const user = await User.findByIdAndUpdate(
      id,
      { subscriptionTier },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, user });
  } catch (error) {
    next(error);
  }
};
