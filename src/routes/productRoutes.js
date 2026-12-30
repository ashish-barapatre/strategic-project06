const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');

router.get('/products', productController.listProducts);
router.get('/products/:id', productController.getProduct);
router.get('/categories', productController.listCategories);
router.get('/brands', productController.listBrands);

module.exports = router;
