const express = require('express');
const router = express.Router();
const { list, create, createBulk, update, remove } = require('../controllers/businessDataController');
const { protect } = require('../middleware/auth');

router.get('/', protect, list);
router.post('/', protect, create);
router.post('/bulk', protect, createBulk);
router.patch('/:id', protect, update);
router.delete('/:id', protect, remove);

module.exports = router;
