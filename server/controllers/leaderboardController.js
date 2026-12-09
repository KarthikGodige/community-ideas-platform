const User = require('../models/User');
const Idea = require('../models/Idea');
const XPLog = require('../models/XPLog');

// @desc    Get XP Leaderboard (all | weekly | monthly)
// @route   GET /api/leaderboard?period=all
exports.getLeaderboard = async (req, res) => {
  try {
    const { period = 'all' } = req.query;

    if (period === 'weekly' || period === 'monthly') {
      const days = period === 'weekly' ? 7 : 30;
      const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

      const leaders = await XPLog.aggregate([
        { $match: { createdAt: { $gte: since } } },
        { $group: { _id: '$user', periodXP: { $sum: '$points' } } },
        { $match: { periodXP: { $gt: 0 } } },
        { $sort: { periodXP: -1 } },
        { $limit: 20 },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'user',
          },
        },
        { $unwind: '$user' },
        {
          $project: {
            _id: '$user._id',
            username: '$user.username',
            profilePicture: '$user.profilePicture',
            level: '$user.level',
            badges: '$user.badges',
            xp: '$periodXP',
            totalXP: '$user.xp',
          },
        },
      ]);

      return res.status(200).json({ success: true, period, leaders });
    }

    const leaders = await User.find()
      .select('username profilePicture level xp badges dailyStreak')
      .sort({ xp: -1 })
      .limit(20);

    res.status(200).json({ success: true, period: 'all', leaders });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get top most-liked ideas & top creators
// @route   GET /api/leaderboard/highlights
exports.getHighlights = async (req, res) => {
  try {
    const [rawTopIdeas, topCreators] = await Promise.all([
      Idea.aggregate([
        { $addFields: { likesCount: { $size: '$likes' } } },
        { $sort: { likesCount: -1, trendingScore: -1 } },
        { $limit: 10 },
      ]),
      Idea.aggregate([
        {
          $group: {
            _id: '$author',
            ideasCount: { $sum: 1 },
            totalLikes: { $sum: { $size: '$likes' } },
          },
        },
        { $sort: { ideasCount: -1, totalLikes: -1 } },
        { $limit: 10 },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'user',
          },
        },
        { $unwind: '$user' },
        {
          $project: {
            _id: '$user._id',
            username: '$user.username',
            profilePicture: '$user.profilePicture',
            level: '$user.level',
            ideasCount: 1,
            totalLikes: 1,
          },
        },
      ]),
    ]);

    const topIdeas = await Idea.populate(rawTopIdeas, {
      path: 'author',
      select: 'username profilePicture level',
    });

    res.status(200).json({ success: true, topIdeas, topCreators });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};