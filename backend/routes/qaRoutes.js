const express = require('express');
const router = express.Router();
const { askQuestion, getHistory, getUsage } = require('../controllers/qaController');
const { protect } = require('../middleware/auth');

router.post('/ask', protect, askQuestion);
router.get('/history', protect, getHistory);
router.get('/usage', protect, getUsage);

module.exports = router;
