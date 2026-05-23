const axios = require('axios');

async function enviarNotificacaoWhatsApp(numero, mensagem) {
  try {
    // Envia via API interna do bot
    const response = await axios.post(
      `${process.env.BACKEND_URL || 'http://localhost:3001'}/api/bot/send`,
      { numero, mensagem },
      { timeout: 10000 }
    );
    return response.data;
  } catch (err) {
    console.error('Erro ao enviar notificação:', err.message);
    return { success: false, error: err.message };
  }
}

module.exports = { enviarNotificacaoWhatsApp };
