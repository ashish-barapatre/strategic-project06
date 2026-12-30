const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const { requireAuth } = require('../middleware/auth');

router.get('/:productId', reviewController.listProductReviews);
router.post('/:productId', requireAuth, reviewController.createReview);

module.exports = router;
