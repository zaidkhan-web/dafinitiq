const express = require('express');
const router = express.Router();
const { listUsers, updateSubscription } = require('../controllers/usersController');
const { protect, requireAdmin } = require('../middleware/auth');

router.use(protect, requireAdmin);

router.get('/', listUsers);
router.patch('/:id/subscription', updateSubscription);

module.exports = router;
