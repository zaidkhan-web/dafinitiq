const express = require('express');
const router = express.Router();
const { getInsights, markAsRead, generate } = require('../controllers/insightController');
const { protect, requirePremium } = require('../middleware/auth');

router.get('/', protect, getInsights);
router.post('/generate', protect, requirePremium, generate);
router.patch('/:id/read', protect, markAsRead);

module.exports = router;
