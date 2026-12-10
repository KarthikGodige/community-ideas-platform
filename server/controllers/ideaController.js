const Idea = require('../models/Idea');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { awardXP, calculateTrendingScore } = require('../utils/gamification');

const escapeRegex = (text) => text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');

// @desc    Publish a new idea (+25 XP)
// @route   POST /api/ideas
exports.createIdea = async (req, res) => {
  try {
    const { title, description, category, tags, images, attachments } = req.body;

    if (!title || !description || !category) {
      return res.status(400).json({ message: 'Title, description, and category are required' });
    }

    let formattedTags = [];
    if (Array.isArray(tags)) {
      formattedTags = tags.map((t) => t.trim().toLowerCase()).filter(Boolean);
    } else if (typeof tags === 'string') {
      formattedTags = tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean);
    }

    const idea = await Idea.create({
      title,
      description,
      category,
      tags: formattedTags,
      images: images || [],
      attachments: attachments || [],
      author: req.user._id,
    });

    idea.trendingScore = calculateTrendingScore(idea);
    await idea.save();

    const gamification = await awardXP(req.user._id, 25, 'Idea Creator');
    const populatedIdea = await idea.populate('author', 'username profilePicture level badges');

    res.status(201).json({
      success: true,
      idea: populatedIdea,
      xpEarned: 25,
      gamification,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all ideas with search, category/tag filter, sorting & pagination
// @route   GET /api/ideas
exports.getIdeas = async (req, res) => {
  try {
    const {
      search = '',
      category = '',
      tag = '',
      sort = 'latest',
      page = 1,
      limit = 10,
    } = req.query;

    const query = {};
    if (category && category !== 'All') query.category = category;
    if (tag) query.tags = tag.toLowerCase().trim();

    if (search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      query.$or = [{ title: regex }, { description: regex }, { tags: regex }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    if (sort === 'mostLiked') {
      const pipeline = [
        { $match: query },
        { $addFields: { likesCount: { $size: '$likes' } } },
        { $sort: { likesCount: -1, createdAt: -1 } },
        { $skip: skip },
        { $limit: limitNum },
      ];

      const rawIdeas = await Idea.aggregate(pipeline);
      const ideas = await Idea.populate(rawIdeas, {
        path: 'author',
        select: 'username profilePicture level badges',
      });
      const total = await Idea.countDocuments(query);

      return res.status(200).json({
        success: true,
        ideas,
        pagination: { total, page: pageNum, pages: Math.ceil(total / limitNum) },
      });
    }

    let sortOption = { createdAt: -1 };
    if (sort === 'trending') sortOption = { trendingScore: -1, createdAt: -1 };
    if (sort === 'mostCommented') sortOption = { commentsCount: -1, createdAt: -1 };

    const [ideas, total] = await Promise.all([
      Idea.find(query)
        .populate('author', 'username profilePicture level badges')
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum),
      Idea.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      ideas,
      pagination: { total, page: pageNum, pages: Math.ceil(total / limitNum) },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single idea by ID
// @route   GET /api/ideas/:id
exports.getIdeaById = async (req, res) => {
  try {
    const idea = await Idea.findById(req.params.id).populate(
      'author',
      'username profilePicture bio level xp badges'
    );
    if (!idea) return res.status(404).json({ message: 'Idea not found' });

    res.status(200).json({ success: true, idea });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update an idea (Author or Admin only)
// @route   PUT /api/ideas/:id
exports.updateIdea = async (req, res) => {
  try {
    const idea = await Idea.findById(req.params.id);
    if (!idea) return res.status(404).json({ message: 'Idea not found' });

    const isOwner = idea.author.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to edit this idea' });
    }

    const { title, description, category, tags, images, attachments } = req.body;
    if (title) idea.title = title;
    if (description) idea.description = description;
    if (category) idea.category = category;
    if (tags !== undefined) {
      idea.tags = Array.isArray(tags)
        ? tags.map((t) => t.trim().toLowerCase()).filter(Boolean)
        : String(tags).split(',').map((t) => t.trim().toLowerCase()).filter(Boolean);
    }
    if (images !== undefined) idea.images = images;
    if (attachments !== undefined) idea.attachments = attachments;

    await idea.save();
    const updatedIdea = await idea.populate('author', 'username profilePicture level badges');

    res.status(200).json({ success: true, idea: updatedIdea });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete an idea (Author or Admin only)
// @route   DELETE /api/ideas/:id
exports.deleteIdea = async (req, res) => {
  try {
    const idea = await Idea.findById(req.params.id);
    if (!idea) return res.status(404).json({ message: 'Idea not found' });

    const isOwner = idea.author.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this idea' });
    }

    await idea.deleteOne();
    res.status(200).json({ success: true, message: 'Idea deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Like / Unlike an idea (+5 XP to author when liked by someone else)
// @route   PUT /api/ideas/:id/like
exports.toggleLike = async (req, res) => {
  try {
    const idea = await Idea.findById(req.params.id);
    if (!idea) return res.status(404).json({ message: 'Idea not found' });

    const userId = req.user._id.toString();
    const alreadyLiked = idea.likes.some((id) => id.toString() === userId);
    const isSelfLike = idea.author.toString() === userId;

    if (alreadyLiked) {
      idea.likes = idea.likes.filter((id) => id.toString() !== userId);
      if (!isSelfLike) await awardXP(idea.author, -5);
    } else {
      idea.likes.push(req.user._id);
      if (!isSelfLike) await awardXP(idea.author, 5);
      if (!isSelfLike) {
        await Notification.create({
        recipient: idea.author,
        sender: req.user._id,
        type: 'like',
        idea: idea._id,
        message: `${req.user.username} liked your idea "${idea.title}"`,
    });
    if (!isSelfLike) {
  const notif = await Notification.create({
    recipient: idea.author,
    sender: req.user._id,
    type: 'like',
    idea: idea._id,
    message: `${req.user.username} liked your idea "${idea.title}"`,
  });
  req.io.to(`user:${idea.author}`).emit('newNotification', notif);
}
}
    }

    idea.trendingScore = calculateTrendingScore(idea);
    await idea.save();
    req.io.to(`idea:${idea._id}`).emit('ideaLiked', {
    ideaId: idea._id,
    likesCount: idea.likes.length,
    });

    res.status(200).json({
      success: true,
      liked: !alreadyLiked,
      likesCount: idea.likes.length,
      trendingScore: idea.trendingScore,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Save / Bookmark or Remove Bookmark
// @route   PUT /api/ideas/:id/bookmark
exports.toggleBookmark = async (req, res) => {
  try {
    const idea = await Idea.findById(req.params.id);
    if (!idea) return res.status(404).json({ message: 'Idea not found' });

    const user = await User.findById(req.user._id);
    const alreadySaved = user.bookmarks.some((id) => id.toString() === idea._id.toString());

    if (alreadySaved) {
      user.bookmarks = user.bookmarks.filter((id) => id.toString() !== idea._id.toString());
      idea.savesCount = Math.max(0, idea.savesCount - 1);
    } else {
      user.bookmarks.push(idea._id);
      idea.savesCount += 1;
    }

    idea.trendingScore = calculateTrendingScore(idea);
    await Promise.all([user.save(), idea.save()]);

    res.status(200).json({
      success: true,
      bookmarked: !alreadySaved,
      savesCount: idea.savesCount,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Increment share count
// @route   PUT /api/ideas/:id/share
exports.shareIdea = async (req, res) => {
  try {
    const idea = await Idea.findById(req.params.id);
    if (!idea) return res.status(404).json({ message: 'Idea not found' });

    idea.sharesCount += 1;
    idea.trendingScore = calculateTrendingScore(idea);
    await idea.save();

    res.status(200).json({ success: true, sharesCount: idea.sharesCount });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Report an idea for moderation
// @route   PUT /api/ideas/:id/report
exports.reportIdea = async (req, res) => {
  try {
    const idea = await Idea.findById(req.params.id);
    if (!idea) return res.status(404).json({ message: 'Idea not found' });

    idea.isReported = true;
    await idea.save();

    res.status(200).json({ success: true, message: 'Idea reported for admin review' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};