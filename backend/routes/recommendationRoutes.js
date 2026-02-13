const express = require('express');
const router = express.Router();
const { getRecommendations, adoptRecommendation, generate } = require('../controllers/recommendationController');
const { protect, requirePremium } = require('../middleware/auth');

router.get('/', protect, getRecommendations);
router.post('/generate', protect, requirePremium, generate);
router.patch('/:id/adopt', protect, adoptRecommendation);

module.exports = router;
