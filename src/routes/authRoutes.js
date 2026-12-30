const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');

router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/logout', authController.logout);
router.get('/me', requireAuth, authController.getProfile);
router.put('/profile', requireAuth, authController.updateProfile);
router.put('/password', requireAuth, authController.changePassword);
router.get('/addresses', requireAuth, authController.listAddresses);
router.post('/addresses', requireAuth, authController.createAddress);
router.delete('/addresses/:id', requireAuth, authController.deleteAddress);

module.exports = router;
