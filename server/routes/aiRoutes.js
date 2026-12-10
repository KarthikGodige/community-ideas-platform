const express = require('express');
const router = express.Router();
const { suggestTitles, improveGrammar } = require('../controllers/aiController');
const { protect } = require('../middlewares/authMiddleware');

router.post('/suggest-titles', protect, suggestTitles);
router.post('/improve-grammar', protect, improveGrammar);

module.exports = router;