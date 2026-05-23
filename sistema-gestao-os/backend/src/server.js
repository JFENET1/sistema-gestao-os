require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const { createServer } = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: process.env.FRONTEND_URL || '*', methods: ['GET', 'POST'] }
});

// Middlewares
app.use(helmet());
app.use(compression());
app.use(cors({ origin: process.env.FRONTEND_URL || '*', credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Servir arquivos estáticos do frontend (build)
app.use(express.static(path.join(__dirname, '../../frontend/build')));

// Rotas
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/clientes', require('./routes/clienteRoutes'));
app.use('/api/chamados', require('./routes/chamadoRoutes'));
app.use('/api/config', require('./routes/configRoutes'));
app.use('/api/bot', require('./routes/botRoutes'));

// Socket.IO para atualizações em tempo real
io.on('connection', (socket) => {
  console.log('🔌 Cliente conectado:', socket.id);

  socket.on('join', (room) => {
    socket.join(room);
  });

  socket.on('disconnect', () => {
    console.log('🔌 Cliente desconectado:', socket.id);
  });
});

// Exportar io para uso nos controllers
global.io = io;

// Inicializar bot WhatsApp (se habilitado)
if (process.env.BOT_ENABLED === 'true') {
  require('./bot/whatsapp');
}

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', bot: global.botStatus || 'desativado' });
});

// Serve React app para qualquer rota não-API
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../../frontend/build', 'index.html'));
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Erro interno do servidor' });
});

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`🚀 Servidor rodando na porta ${PORT}`);
  console.log(`📱 Ambiente: ${process.env.NODE_ENV || 'development'}`);
});
