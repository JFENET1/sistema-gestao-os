const express = require('express');
const router = express.Router();
const { authMiddleware, requireRole } = require('../middleware/auth');

router.post('/send', async (req, res) => {
  try {
    const { numero, mensagem } = req.body;

    if (!global.whatsappClient || global.botStatus !== 'conectado') {
      return res.status(503).json({ error: 'Bot não está conectado' });
    }

    const chatId = `${numero.replace(/\D/g, '')}@c.us`;
    await global.whatsappClient.sendMessage(chatId, mensagem);

    res.json({ success: true, message: 'Mensagem enviada' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/log', async (req, res) => {
  try {
    const prisma = require('../config/database');
    const { phone, message, response, type } = req.body;

    await prisma.botLog.create({
      data: { phone, message, response, type }
    });

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/qr', authMiddleware, requireRole('admin'), async (req, res) => {
  // O QR é exibido no terminal/logs. Aqui retornamos o status.
  res.json({ status: global.botStatus || 'desconhecido' });
});

module.exports = router;
