const express = require('express');
const router = express.Router();
const {
  getAnalytics,
  getReportedContent,
  toggleFeatureIdea,
  dismissIdeaReport,
  removeIdea,
} = require('../controllers/adminController');
const { protect } = require('../middlewares/authMiddleware');
const { adminOnly } = require('../middlewares/adminMiddleware');

// Every route here requires login + admin role
router.use(protect, adminOnly);

router.get('/analytics', getAnalytics);
router.get('/reported', getReportedContent);
router.put('/ideas/:id/feature', toggleFeatureIdea);
router.put('/ideas/:id/dismiss', dismissIdeaReport);
router.delete('/ideas/:id', removeIdea);

module.exports = router;