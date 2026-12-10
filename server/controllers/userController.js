const User = require('../models/User');
const Idea = require('../models/Idea');
const Notification = require('../models/Notification');

const escapeRegex = (text) => text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');

// @desc    Search users by username
// @route   GET /api/users/search?q=karthik
exports.searchUsers = async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) return res.status(200).json({ success: true, users: [] });

    const regex = new RegExp(escapeRegex(q), 'i');
    const users = await User.find({ username: regex })
      .select('username profilePicture bio level xp badges followers')
      .limit(20);

    res.status(200).json({ success: true, users });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get logged-in user's saved/bookmarked ideas
// @route   GET /api/users/me/bookmarks
exports.getMyBookmarks = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: 'bookmarks',
      populate: { path: 'author', select: 'username profilePicture level badges' },
    });

    res.status(200).json({ success: true, bookmarks: user.bookmarks || [] });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update logged-in user's profile (bio, profilePicture)
// @route   PUT /api/users/profile
exports.updateProfile = async (req, res) => {
  try {
    const { bio, profilePicture } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (bio !== undefined) user.bio = bio;
    if (profilePicture !== undefined) user.profilePicture = profilePicture;

    await user.save();
    res.status(200).json({
      success: true,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        profilePicture: user.profilePicture,
        bio: user.bio,
        xp: user.xp,
        level: user.level,
        badges: user.badges,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Follow / Unfollow a user
// @route   PUT /api/users/:id/follow
exports.toggleFollow = async (req, res) => {
  try {
    const targetUserId = req.params.id;
    const currentUserId = req.user._id.toString();

    if (targetUserId === currentUserId) {
      return res.status(400).json({ message: 'You cannot follow yourself' });
    }

    const [targetUser, currentUser] = await Promise.all([
      User.findById(targetUserId),
      User.findById(currentUserId),
    ]);

    if (!targetUser) return res.status(404).json({ message: 'User not found' });

    const isFollowing = currentUser.following.some((id) => id.toString() === targetUserId);

    if (isFollowing) {
      currentUser.following = currentUser.following.filter((id) => id.toString() !== targetUserId);
      targetUser.followers = targetUser.followers.filter((id) => id.toString() !== currentUserId);
    } else {
      currentUser.following.push(targetUser._id);
      targetUser.followers.push(currentUser._id);

      // Unlock Community Leader badge at 10 followers
      if (targetUser.followers.length >= 10 && !targetUser.badges.includes('Community Leader')) {
        targetUser.badges.push('Community Leader');
      }

      const notif = await Notification.create({
        recipient: targetUser._id,
        sender: currentUser._id,
        type: 'follow',
        message: `${currentUser.username} started following you`,
      });
      req.io.to(`user:${targetUser._id}`).emit('newNotification', notif);
    }

    await Promise.all([currentUser.save(), targetUser.save()]);

    res.status(200).json({
      success: true,
      following: !isFollowing,
      followersCount: targetUser.followers.length,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get public user profile + their ideas + stats
// @route   GET /api/users/:username
exports.getUserProfile = async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username })
      .select('-password -email')
      .populate('followers', 'username profilePicture')
      .populate('following', 'username profilePicture');

    if (!user) return res.status(404).json({ message: 'User not found' });

    const ideas = await Idea.find({ author: user._id })
      .populate('author', 'username profilePicture level badges')
      .sort({ createdAt: -1 });

    const totalLikes = ideas.reduce((sum, idea) => sum + (idea.likes ? idea.likes.length : 0), 0);

    res.status(200).json({
      success: true,
      profile: user,
      stats: {
        ideasPosted: ideas.length,
        totalLikes,
        followersCount: user.followers.length,
        followingCount: user.following.length,
      },
      ideas,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};