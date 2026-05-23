const express = require('express');
const router = express.Router();
const clienteController = require('../controllers/clienteController');
const { authMiddleware } = require('../middleware/auth');

router.get('/', authMiddleware, clienteController.list);
router.post('/', authMiddleware, clienteController.create);
router.get('/phone/:phone', authMiddleware, clienteController.getByPhone);
router.put('/:id', authMiddleware, clienteController.update);
router.delete('/:id', authMiddleware, clienteController.delete);

module.exports = router;
