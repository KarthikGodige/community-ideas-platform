const express = require('express');
const router = express.Router();
const {
  createIdea,
  getIdeas,
  getIdeaById,
  updateIdea,
  deleteIdea,
  toggleLike,
  toggleBookmark,
  shareIdea,
  reportIdea,
} = require('../controllers/ideaController');
const { protect } = require('../middlewares/authMiddleware');

router.route('/')
  .get(getIdeas)
  .post(protect, createIdea);

router.route('/:id')
  .get(getIdeaById)
  .put(protect, updateIdea)
  .delete(protect, deleteIdea);

router.put('/:id/like', protect, toggleLike);
router.put('/:id/bookmark', protect, toggleBookmark);
router.put('/:id/share', shareIdea);
router.put('/:id/report', protect, reportIdea);

module.exports = router;