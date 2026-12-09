const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Helper to generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d',
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
exports.register = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Please provide all required fields' });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      return res.status(400).json({ message: 'Username or Email is already registered' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user with 50 Welcome XP
    const user = await User.create({
      username,
      email,
      password: hashedPassword,
      xp: 50, // Welcome XP Bonus!
      level: 1,
      badges: ['Community Newbie'],
      lastLoginDate: new Date(),
      dailyStreak: 1,
    });

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        profilePicture: user.profilePicture,
        role: user.role,
        xp: user.xp,
        level: user.level,
        badges: user.badges,
        dailyStreak: user.dailyStreak,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Login user & award daily login streak XP
// @route   POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }

    // Find user by email and explicitly request the password field
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // --- DAILY LOGIN STREAK & XP ENGINE ---
    const now = new Date();
    const lastLogin = user.lastLoginDate ? new Date(user.lastLoginDate) : null;
    let earnedXP = 0;

    if (lastLogin) {
      const diffInHours = (now - lastLogin) / (1000 * 60 * 60);

      // If user logs in on a new day (between 24 and 48 hours), increase streak
      if (diffInHours >= 24 && diffInHours < 48) {
        user.dailyStreak += 1;
        earnedXP = 15; // 15 XP for maintaining streak
      } else if (diffInHours >= 48) {
        // Missed a day: reset streak back to 1
        user.dailyStreak = 1;
        earnedXP = 5;
      }
    } else {
      user.dailyStreak = 1;
      earnedXP = 5;
    }

    user.xp += earnedXP;
    user.lastLoginDate = now;

    // Recalculate level: Every 100 XP unlocks the next level
    user.level = Math.floor(user.xp / 100) + 1;
    await user.save();

    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      token,
      earnedXP,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        profilePicture: user.profilePicture,
        role: user.role,
        xp: user.xp,
        level: user.level,
        badges: user.badges,
        dailyStreak: user.dailyStreak,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get current logged in user profile
// @route   GET /api/auth/me
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .populate('followers', 'username profilePicture')
      .populate('following', 'username profilePicture');

    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};