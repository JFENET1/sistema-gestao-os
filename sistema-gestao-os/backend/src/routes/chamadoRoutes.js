const express = require('express');
const router = express.Router();
const chamadoController = require('../controllers/chamadoController');
const { authMiddleware } = require('../middleware/auth');

router.get('/', authMiddleware, chamadoController.list);
router.post('/', authMiddleware, chamadoController.create);
router.get('/dashboard', authMiddleware, chamadoController.dashboard);
router.get('/:id', authMiddleware, chamadoController.getById);
router.put('/:id', authMiddleware, chamadoController.update);
router.delete('/:id', authMiddleware, chamadoController.delete);
router.post('/:id/whatsapp', authMiddleware, chamadoController.exportarWhatsApp);

module.exports = router;
