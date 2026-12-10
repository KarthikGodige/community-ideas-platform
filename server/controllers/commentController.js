const Comment = require('../models/Comment');
const Idea = require('../models/Idea');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { awardXP, calculateTrendingScore } = require('../utils/gamification');

// @desc    Add a comment (or reply) to an idea (+5 XP)
// @route   POST /api/comments/:ideaId
exports.addComment = async (req, res) => {
  try {
    const { content, parentComment } = req.body;
    const { ideaId } = req.params;

    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Comment text is required' });
    }

    const idea = await Idea.findById(ideaId);
    if (!idea) return res.status(404).json({ message: 'Idea not found' });

    const comment = await Comment.create({
      idea: ideaId,
      author: req.user._id,
      content: content.trim(),
      parentComment: parentComment || null,
    });

    idea.commentsCount += 1;
    idea.trendingScore = calculateTrendingScore(idea);
    await idea.save();

    // Award +5 XP for helpful community discussion
    await awardXP(req.user._id, 5);
    // Notify idea author (if someone else commented)
if (idea.author.toString() !== req.user._id.toString()) {
    const notif = await Notification.create({
    recipient: idea.author,
    sender: req.user._id,
    type: 'comment',
    idea: idea._id,
    message: `${req.user.username} commented on "${idea.title}"`,
  });
  req.io.to(`user:${notif.recipient}`).emit('newNotification', notif);
}

// Notify any @mentioned users
const mentions = [...new Set((content.match(/@([a-zA-Z0-9_]+)/g) || []).map((m) => m.slice(1)))];
if (mentions.length > 0) {
  const mentionedUsers = await User.find({ username: { $in: mentions } }).select('_id');
  for (const target of mentionedUsers) {
    if (target._id.toString() !== req.user._id.toString()) {
      const notif = await Notification.create({
        recipient: target._id,
        sender: req.user._id,
        type: 'mention',
        idea: idea._id,
        message: `${req.user.username} mentioned you in a comment on "${idea.title}"`,
      });
      req.io.to(`user:${notif.recipient}`).emit('newNotification', notif);
    }
  }
}

    const populatedComment = await comment.populate(
      'author',
      'username profilePicture level badges'
    );
    req.io.to(`idea:${ideaId}`).emit('newComment', populatedComment);

    res.status(201).json({
      success: true,
      comment: populatedComment,
      commentsCount: idea.commentsCount,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all comments for an idea
// @route   GET /api/comments/:ideaId
exports.getCommentsByIdea = async (req, res) => {
  try {
    const comments = await Comment.find({ idea: req.params.ideaId })
      .populate('author', 'username profilePicture level badges')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, comments });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a comment (Author or Admin)
// @route   DELETE /api/comments/:commentId
exports.deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.commentId);
    if (!comment) return res.status(404).json({ message: 'Comment not found' });

    const isOwner = comment.author.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this comment' });
    }

    const ideaId = comment.idea;

    // Delete the comment and any replies under it
    await Comment.deleteMany({
      $or: [{ _id: comment._id }, { parentComment: comment._id }],
    });

    // Recalculate accurate commentsCount
    const idea = await Idea.findById(ideaId);
    if (idea) {
      idea.commentsCount = await Comment.countDocuments({ idea: ideaId });
      idea.trendingScore = calculateTrendingScore(idea);
      await idea.save();
    }

    res.status(200).json({ success: true, message: 'Comment deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Like / Unlike a comment
// @route   PUT /api/comments/:commentId/like
exports.toggleCommentLike = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.commentId);
    if (!comment) return res.status(404).json({ message: 'Comment not found' });

    const userId = req.user._id.toString();
    const alreadyLiked = comment.likes.some((id) => id.toString() === userId);

    if (alreadyLiked) {
      comment.likes = comment.likes.filter((id) => id.toString() !== userId);
    } else {
      comment.likes.push(req.user._id);
    }

    await comment.save();
    res.status(200).json({
      success: true,
      liked: !alreadyLiked,
      likesCount: comment.likes.length,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};