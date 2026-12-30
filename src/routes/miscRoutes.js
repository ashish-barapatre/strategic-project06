const express = require('express');
const router = express.Router();
const miscController = require('../controllers/miscController');

router.post('/newsletter', miscController.subscribeNewsletter);
router.post('/contact', miscController.submitContact);

module.exports = router;
