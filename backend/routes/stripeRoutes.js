const express = require('express');
const router = express.Router();
const { createCheckoutSession, verifySession } = require('../controllers/stripeController');
const { protect } = require('../middleware/auth');

router.post('/create-checkout-session', protect, createCheckoutSession);
router.get('/verify-session', protect, verifySession);

module.exports = router;
