const express = require('express');
const router = express.Router();
const configController = require('../controllers/configController');
const { authMiddleware, requireRole } = require('../middleware/auth');

router.get('/', authMiddleware, configController.get);
router.put('/', authMiddleware, requireRole('admin'), configController.update);
router.get('/bot/status', authMiddleware, configController.getBotStatus);
router.post('/bot/toggle', authMiddleware, requireRole('admin'), configController.toggleBot);
router.get('/bot/logs', authMiddleware, requireRole('admin'), configController.getBotLogs);

module.exports = router;
