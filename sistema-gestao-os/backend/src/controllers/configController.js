const prisma = require('../config/database');

exports.get = async (req, res) => {
  try {
    const configs = await prisma.configuracao.findMany();
    const configMap = {};
    configs.forEach(c => configMap[c.chave] = c.valor);
    res.json(configMap);
  } catch (err) {
    res.status(500).json({ error: 'Erro ao buscar configurações' });
  }
};

exports.update = async (req, res) => {
  try {
    const updates = req.body;
    for (const [chave, valor] of Object.entries(updates)) {
      await prisma.configuracao.upsert({
        where: { chave },
        update: { valor },
        create: { chave, valor }
      });
    }
    res.json({ message: 'Configurações atualizadas' });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao atualizar configurações' });
  }
};

exports.getBotStatus = async (req, res) => {
  try {
    const botEnabled = process.env.BOT_ENABLED === 'true';
    res.json({ enabled: botEnabled, status: global.botStatus || 'desconhecido' });
  } catch (err) {
    res.status(500).json({ error: 'Erro' });
  }
};

exports.toggleBot = async (req, res) => {
  try {
    const { enabled } = req.body;
    process.env.BOT_ENABLED = enabled ? 'true' : 'false';
    res.json({ enabled, message: `Bot ${enabled ? 'ativado' : 'desativado'}` });
  } catch (err) {
    res.status(500).json({ error: 'Erro' });
  }
};

exports.getBotLogs = async (req, res) => {
  try {
    const logs = await prisma.botLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100
    });
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: 'Erro ao buscar logs' });
  }
};
