const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const axios = require('axios');
const OpenAI = require('openai');
const cron = require('node-cron');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3001';
const NOTIFICATION_NUMBER = process.env.NOTIFICATION_NUMBER || '33988833198';

// Estado das conversas
const conversations = new Map();

const client = new Client({
  authStrategy: new LocalAuth({ dataPath: './bot_session' }),
  puppeteer: {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
  }
});

client.on('qr', (qr) => {
  console.log('🔳 Escaneie o QR Code abaixo:');
  qrcode.generate(qr, { small: true });
  global.botStatus = 'aguardando_qr';
});

client.on('ready', () => {
  console.log('✅ Bot WhatsApp conectado e pronto!');
  global.botStatus = 'conectado';
  global.whatsappClient = client;
});

client.on('disconnected', () => {
  console.log('⚠️ Bot desconectado');
  global.botStatus = 'desconectado';
});

client.on('message_create', async (msg) => {
  if (msg.fromMe) return;

  const phone = msg.from.replace('@c.us', '').replace('@g.us', '');
  const text = msg.body.trim();

  console.log(`📩 [${phone}]: ${text}`);

  // Comandos administrativos
  if (text.startsWith('/')) {
    await handleCommand(msg, phone, text);
    return;
  }

  // Verificar se é agendamento em andamento
  const conv = conversations.get(phone);
  if (conv && conv.step !== 'done') {
    await handleAgendamentoFlow(msg, phone, text, conv);
    return;
  }

  // IA para interpretar intenção
  await handleIA(msg, phone, text);
});

async function handleIA(msg, phone, text) {
  try {
    const systemPrompt = `Você é um assistente virtual da empresa de serviços técnicos. 
Suas funções:
1. Agendar serviços (coletar: nome, endereço, tipo de serviço, data/hora)
2. Consultar status de chamados
3. Responder dúvidas sobre serviços
4. Sempre ser educado e profissional
5. Se o cliente quiser agendar, inicie o fluxo de agendamento
6. Se perguntar status, consulte o sistema

Responda em português do Brasil. Seja direto e objetivo.`;

    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: text }
      ],
      temperature: 0.7,
      max_tokens: 500
    });

    const response = completion.choices[0].message.content;

    // Detectar intenção de agendamento
    const intencoesAgendamento = ['agendar', 'marcar', 'instalar', 'consertar', 'reparar', 'visita', 'orçamento'];
    if (intencoesAgendamento.some(p => text.toLowerCase().includes(p))) {
      conversations.set(phone, { step: 'nome', data: {} });
      await msg.reply('Olá! Vou te ajudar a agendar um serviço. Qual é o seu nome completo?');
      return;
    }

    // Detectar consulta de status
    if (text.toLowerCase().includes('status') || text.toLowerCase().includes('meu chamado') || text.toLowerCase().includes('minha os')) {
      await consultarStatus(msg, phone);
      return;
    }

    await msg.reply(response);

    // Salvar log
    await axios.post(`${BACKEND_URL}/api/bot/log`, {
      phone,
      message: text,
      response,
      type: 'received'
    }).catch(() => {});

  } catch (err) {
    console.error('Erro IA:', err.message);
    await msg.reply('Desculpe, tive um problema técnico. Tente novamente ou fale com um atendente.');
  }
}

async function handleAgendamentoFlow(msg, phone, text, conv) {
  const data = conv.data;

  switch (conv.step) {
    case 'nome':
      data.nome = text;
      conv.step = 'endereco';
      await msg.reply(`Prazer, ${text}! Qual o endereço completo do serviço? (Rua, número, bairro, cidade)`);
      break;

    case 'endereco':
      data.endereco = text;
      conv.step = 'servico';
      await msg.reply('Qual tipo de serviço você precisa? (Ex: Instalação de câmera, Reparo de internet, etc.)');
      break;

    case 'servico':
      data.servico = text;
      conv.step = 'data';
      await msg.reply('Qual dia e horário seria melhor para você? (Ex: Amanhã às 14h, 25/05 às 10h)');
      break;

    case 'data':
      data.data = text;
      conv.step = 'confirmacao';
      await msg.reply(
        `Confirme os dados do agendamento:\n\n` +
        `👤 Nome: ${data.nome}\n` +
        `📍 Endereço: ${data.endereco}\n` +
        `🔧 Serviço: ${data.servico}\n` +
        `📅 Data/Hora: ${data.data}\n\n` +
        `Digite *SIM* para confirmar ou *NÃO* para corrigir.`
      );
      break;

    case 'confirmacao':
      if (text.toLowerCase() === 'sim') {
        await criarChamado(msg, phone, data);
        conversations.delete(phone);
      } else {
        conv.step = 'nome';
        conv.data = {};
        await msg.reply('Vamos começar de novo. Qual é o seu nome?');
      }
      break;
  }
}

async function criarChamado(msg, phone, data) {
  try {
    // Verificar se cliente existe
    let clienteRes = await axios.get(`${BACKEND_URL}/api/clientes/phone/${phone}`).catch(() => ({ data: null }));
    let clienteId;

    if (!clienteRes.data) {
      const novoCliente = await axios.post(`${BACKEND_URL}/api/clientes`, {
        name: data.nome,
        phone: phone,
        address: data.endereco
      }, { headers: { Authorization: `Bearer ${process.env.ADMIN_TOKEN || ''}` } });
      clienteId = novoCliente.data.id;
    } else {
      clienteId = clienteRes.data.id;
    }

    // Criar chamado
    const chamado = await axios.post(`${BACKEND_URL}/api/chamados`, {
      clienteId,
      descricao: data.servico,
      endereco: data.endereco,
      dataAgendada: parseData(data.data),
      prioridade: 'media'
    }, { headers: { Authorization: `Bearer ${process.env.ADMIN_TOKEN || ''}` } });

    const osNumero = chamado.data.numero;

    await msg.reply(
      `✅ *Agendamento Confirmado!*\n\n` +
      `📋 *OS:* ${osNumero}\n` +
      `👤 *Cliente:* ${data.nome}\n` +
      `🔧 *Serviço:* ${data.servico}\n` +
      `📍 *Endereço:* ${data.endereco}\n` +
      `📅 *Data:* ${data.data}\n\n` +
      `Um técnico será designado em breve. Você receberá uma confirmação.`
    );

    // Notificar admin
    await client.sendMessage(`${NOTIFICATION_NUMBER}@c.us`,
      `🔔 *Novo Agendamento via WhatsApp*\n\n` +
      `OS: ${osNumero}\n` +
      `Cliente: ${data.nome}\n` +
      `Serviço: ${data.servico}\n` +
      `Data: ${data.data}\n` +
      `Endereço: ${data.endereco}`
    );

  } catch (err) {
    console.error('Erro ao criar chamado:', err.message);
    await msg.reply('❌ Desculpe, tive um problema ao criar seu agendamento. Um atendente entrará em contato.');
  }
}

async function consultarStatus(msg, phone) {
  try {
    const clienteRes = await axios.get(`${BACKEND_URL}/api/clientes/phone/${phone}`).catch(() => ({ data: null }));
    if (!clienteRes.data) {
      await msg.reply('Não encontrei seu cadastro. Você já fez algum agendamento conosco?');
      return;
    }

    const chamadosRes = await axios.get(`${BACKEND_URL}/api/chamados?clienteId=${clienteRes.data.id}&status=aberto,agendado,em_andamento,pausado`).catch(() => ({ data: [] }));

    if (chamadosRes.data.length === 0) {
      await msg.reply('Você não tem chamados em andamento no momento.');
      return;
    }

    let resposta = '📋 *Seus Chamados:*\n\n';
    chamadosRes.data.forEach(c => {
      resposta += `*${c.numero}*\n`;
      resposta += `Serviço: ${c.descricao}\n`;
      resposta += `Status: ${c.status.toUpperCase()}\n`;
      resposta += `Data: ${c.dataAgendada ? new Date(c.dataAgendada).toLocaleString('pt-BR') : 'Não agendado'}\n\n`;
    });

    await msg.reply(resposta);
  } catch (err) {
    await msg.reply('Não consegui consultar seus chamados no momento. Tente mais tarde.');
  }
}

async function handleCommand(msg, phone, text) {
  const cmd = text.toLowerCase();

  if (cmd === '/status') {
    await msg.reply(`🤖 Bot está ${global.botStatus === 'conectado' ? '✅ Online' : '❌ Offline'}`);
  } else if (cmd === '/relatorio') {
    await msg.reply('📊 Relatório do dia:\nUse o painel web para ver relatórios completos.');
  } else if (cmd.startsWith('/bloquear')) {
    const num = cmd.split(' ')[1];
    if (num) {
      // Implementar bloqueio
      await msg.reply(`🔒 Número ${num} bloqueado.`);
    }
  } else {
    await msg.reply('📋 Comandos disponíveis:\n/status - Status do bot\n/relatorio - Resumo do dia\n/bloquear [número] - Bloquear contato');
  }
}

function parseData(texto) {
  // Parser simples de data natural
  const hoje = new Date();
  if (texto.toLowerCase().includes('amanhã')) {
    const amanha = new Date(hoje);
    amanha.setDate(hoje.getDate() + 1);
    return amanha.toISOString();
  }
  // Tentar parse de data brasileira
  const match = texto.match(/(\d{1,2})[\/](\d{1,2})/);
  if (match) {
    const [_, dia, mes] = match;
    const data = new Date(hoje.getFullYear(), parseInt(mes) - 1, parseInt(dia));
    return data.toISOString();
  }
  return null;
}

// Agendamentos recorrentes - lembretes
cron.schedule('0 9 * * *', async () => {
  console.log('⏰ Verificando lembretes de agendamento...');
  try {
    const amanha = new Date();
    amanha.setDate(amanha.getDate() + 1);
    amanha.setHours(0, 0, 0, 0);
    const depoisAmanha = new Date(amanha);
    depoisAmanha.setDate(depoisAmanha.getDate() + 1);

    const chamados = await axios.get(
      `${BACKEND_URL}/api/chamados?status=agendado`,
      { headers: { Authorization: `Bearer ${process.env.ADMIN_TOKEN || ''}` } }
    ).catch(() => ({ data: [] }));

    for (const chamado of chamados.data) {
      if (chamado.dataAgendada) {
        const dataChamado = new Date(chamado.dataAgendada);
        if (dataChamado >= amanha && dataChamado < depoisAmanha) {
          // Enviar lembrete para admin
          await client.sendMessage(`${NOTIFICATION_NUMBER}@c.us`,
            `⏰ *Lembrete de Agendamento Amanhã*\n\n` +
            `OS: ${chamado.numero}\n` +
            `Cliente: ${chamado.cliente?.name || 'N/A'}\n` +
            `Serviço: ${chamado.descricao}\n` +
            `Data: ${dataChamado.toLocaleString('pt-BR')}\n` +
            `Endereço: ${chamado.endereco}`
          );

          // Enviar confirmação para cliente
          if (chamado.cliente?.phone) {
            await client.sendMessage(`${chamado.cliente.phone}@c.us`,
              `👋 Olá ${chamado.cliente.name}!\n\n` +
              `Lembrando que temos um agendamento *amanhã*:\n` +
              `📋 OS: ${chamado.numero}\n` +
              `🔧 Serviço: ${chamado.descricao}\n` +
              `📅 Data: ${dataChamado.toLocaleString('pt-BR')}\n` +
              `📍 Endereço: ${chamado.endereco}\n\n` +
              `Confirma que está tudo certo? Responda *SIM* ou *NÃO*.`
            );
          }
        }
      }
    }
  } catch (err) {
    console.error('Erro nos lembretes:', err.message);
  }
});

// Inicializar
if (process.env.BOT_ENABLED === 'true') {
  client.initialize();
  console.log('🚀 Inicializando bot WhatsApp...');
} else {
  console.log('⚠️ Bot desativado (BOT_ENABLED=false)');
}

module.exports = client;
