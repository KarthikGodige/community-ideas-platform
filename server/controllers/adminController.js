const User = require('../models/User');
const Idea = require('../models/Idea');
const Comment = require('../models/Comment');

// @desc    Get platform analytics
// @route   GET /api/admin/analytics
exports.getAnalytics = async (req, res) => {
  try {
    const [totalUsers, totalIdeas, totalComments, reportedIdeasCount, categoryStats] =
      await Promise.all([
        User.countDocuments(),
        Idea.countDocuments(),
        Comment.countDocuments(),
        Idea.countDocuments({ isReported: true }),
        Idea.aggregate([
          { $group: { _id: '$category', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ]),
      ]);

    res.status(200).json({
      success: true,
      analytics: {
        totalUsers,
        totalIdeas,
        totalComments,
        reportedIdeasCount,
        categoryStats,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get reported ideas & comments for moderation
// @route   GET /api/admin/reported
exports.getReportedContent = async (req, res) => {
  try {
    const [reportedIdeas, reportedComments] = await Promise.all([
      Idea.find({ isReported: true }).populate('author', 'username email'),
      Comment.find({ isReported: true })
        .populate('author', 'username email')
        .populate('idea', 'title'),
    ]);

    res.status(200).json({ success: true, reportedIdeas, reportedComments });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Toggle Featured status on an idea
// @route   PUT /api/admin/ideas/:id/feature
exports.toggleFeatureIdea = async (req, res) => {
  try {
    const idea = await Idea.findById(req.params.id);
    if (!idea) return res.status(404).json({ message: 'Idea not found' });

    idea.isFeatured = !idea.isFeatured;
    await idea.save();

    res.status(200).json({ success: true, isFeatured: idea.isFeatured, idea });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Dismiss report on an idea (mark safe)
// @route   PUT /api/admin/ideas/:id/dismiss
exports.dismissIdeaReport = async (req, res) => {
  try {
    const idea = await Idea.findByIdAndUpdate(
      req.params.id,
      { isReported: false },
      { new: true }
    );
    if (!idea) return res.status(404).json({ message: 'Idea not found' });

    res.status(200).json({ success: true, message: 'Report dismissed', idea });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete any spam/reported idea and its comments
// @route   DELETE /api/admin/ideas/:id
exports.removeIdea = async (req, res) => {
  try {
    const idea = await Idea.findById(req.params.id);
    if (!idea) return res.status(404).json({ message: 'Idea not found' });

    await Comment.deleteMany({ idea: idea._id });
    await idea.deleteOne();

    res.status(200).json({ success: true, message: 'Idea and its comments removed by admin' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};