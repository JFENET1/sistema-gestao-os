const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authMiddleware, requireRole } = require('../middleware/auth');

router.post('/login', authController.login);
router.post('/register', authMiddleware, requireRole('admin'), authController.register);
router.get('/me', authMiddleware, authController.me);
router.get('/users', authMiddleware, requireRole('admin'), authController.listUsers);
router.put('/users/:id', authMiddleware, requireRole('admin'), authController.updateUser);

module.exports = router;
