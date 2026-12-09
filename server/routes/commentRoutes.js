const express = require('express');
const router = express.Router();
const {
  addComment,
  getCommentsByIdea,
  deleteComment,
  toggleCommentLike,
} = require('../controllers/commentController');
const { protect } = require('../middlewares/authMiddleware');

router.route('/:ideaId')
  .get(getCommentsByIdea)
  .post(protect, addComment);

router.delete('/item/:commentId', protect, deleteComment);
router.put('/item/:commentId/like', protect, toggleCommentLike);

module.exports = router;