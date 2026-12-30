const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { requireAdmin } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

router.post('/login', adminController.adminLogin);

router.use(requireAdmin);
router.get('/stats', adminController.getStats);
router.post('/upload', upload.single('image'), adminController.handleImageUpload);

router.post('/products', adminController.createProduct);
router.put('/products/:id', adminController.updateProduct);
router.delete('/products/:id', adminController.deleteProduct);

router.post('/categories', adminController.createCategory);
router.delete('/categories/:id', adminController.deleteCategory);

router.post('/brands', adminController.createBrand);
router.delete('/brands/:id', adminController.deleteBrand);

router.get('/orders', adminController.listAllOrders);
router.put('/orders/:id/status', adminController.updateOrderStatus);

router.get('/users', adminController.listUsers);
router.get('/reviews', adminController.listAllReviews);
router.delete('/reviews/:id', adminController.deleteReview);

module.exports = router;
