const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);
router.post('/', orderController.createOrder);
router.get('/', orderController.listMyOrders);
router.get('/:id', orderController.getMyOrder);
router.post('/:id/cancel', orderController.cancelOrder);

module.exports = router;
