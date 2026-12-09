const mongoose = require('mongoose');

const ideaSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Detailed description is required'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: [
        'Startup Ideas',
        'AI Ideas',
        'Web Development',
        'Mobile Apps',
        'IoT',
        'Cyber Security',
        'Blockchain',
        'Robotics',
        'UI/UX',
        'Open Source',
        'College Projects',
        'Other',
      ],
      default: 'College Projects',
    },
    tags: [
      {
        type: String,
        trim: true,
      },
    ],
    images: [
      {
        type: String,
      },
    ],
    attachments: [
      {
        name: String,
        url: String,
      },
    ],
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // Interactions
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    commentsCount: {
      type: Number,
      default: 0,
    },
    savesCount: {
      type: Number,
      default: 0,
    },
    sharesCount: {
      type: Number,
      default: 0,
    },
    // Ranking Score for "Trending" Feed
    trendingScore: {
      type: Number,
      default: 0,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isReported: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Indexing for high-speed searches and filters
ideaSchema.index({ title: 'text', description: 'text', tags: 'text' });
ideaSchema.index({ category: 1, createdAt: -1 });
ideaSchema.index({ trendingScore: -1 });

module.exports = mongoose.model('Idea', ideaSchema);