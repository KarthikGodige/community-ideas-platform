const mongoose = require('mongoose');

const xpLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    points: {
      type: Number,
      required: true,
    },
    reason: {
      type: String,
      default: 'activity',
    },
  },
  { timestamps: true }
);

xpLogSchema.index({ createdAt: -1, user: 1 });

module.exports = mongoose.model('XPLog', xpLogSchema);