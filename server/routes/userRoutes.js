const express = require('express');
const router = express.Router();
const {
  searchUsers,
  getMyBookmarks,
  updateProfile,
  toggleFollow,
  getUserProfile,
} = require('../controllers/userController');
const { protect } = require('../middlewares/authMiddleware');

router.get('/search', searchUsers);
router.get('/me/bookmarks', protect, getMyBookmarks);
router.put('/profile', protect, updateProfile);
router.put('/:id/follow', protect, toggleFollow);
router.get('/:username', getUserProfile);

module.exports = router;