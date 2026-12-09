const express = require('express');
const router = express.Router();
const { getLeaderboard, getHighlights } = require('../controllers/leaderboardController');

router.get('/', getLeaderboard);
router.get('/highlights', getHighlights);

module.exports = router;