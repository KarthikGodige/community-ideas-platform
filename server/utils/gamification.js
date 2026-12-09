const User = require('../models/User');
const XPLog = require('../models/XPLog');
const Notification = require('../models/Notification');

/**
 * Awards (or deducts) XP, logs it for weekly/monthly leaderboards,
 * recalculates level, and triggers achievement notifications.
 */
const awardXP = async (userId, points, badgeToUnlock = null, reason = 'activity') => {
  const user = await User.findById(userId);
  if (!user) return null;

  user.xp = Math.max(0, user.xp + points);
  user.level = Math.floor(user.xp / 100) + 1;

  const newlyUnlocked = [];
  const tryUnlock = (badgeName) => {
    if (badgeName && !user.badges.includes(badgeName)) {
      user.badges.push(badgeName);
      newlyUnlocked.push(badgeName);
    }
  };

  if (user.xp >= 200) tryUnlock('Rising Innovator');
  if (user.xp >= 500) tryUnlock('Top Contributor');
  if (user.xp >= 1000) tryUnlock('Innovation Champion');
  if (badgeToUnlock) tryUnlock(badgeToUnlock);

  await user.save();

  if (points !== 0) {
    await XPLog.create({ user: userId, points, reason });
  }

  for (const badge of newlyUnlocked) {
    await Notification.create({
      recipient: userId,
      type: 'achievement',
      message: `Achievement Unlocked: You earned the "${badge}" badge!`,
    });
  }

  return {
    xp: user.xp,
    level: user.level,
    badges: user.badges,
    newlyUnlocked,
  };
};

const calculateTrendingScore = (idea) => {
  const likesCount = idea.likes ? idea.likes.length : 0;
  const engagement =
    likesCount * 3 +
    (idea.commentsCount || 0) * 4 +
    (idea.savesCount || 0) * 5 +
    (idea.sharesCount || 0) * 2;

  const ageInHours = (Date.now() - new Date(idea.createdAt).getTime()) / (1000 * 60 * 60);
  return Number(((engagement + 1) / Math.pow(ageInHours + 2, 1.5)).toFixed(4));
};

module.exports = { awardXP, calculateTrendingScore };