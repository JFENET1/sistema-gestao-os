const prisma = require('../config/database');
const { calcularDistancia, geocodificarEndereco } = require('../utils/kmCalculator');
const { enviarNotificacaoWhatsApp } = require('../utils/notifications');

function gerarNumeroOS() {
  const ano = new Date().getFullYear();
  const random = Math.floor(1000 + Math.random() * 9000);
  return `OS-${ano}-${random}`;
}

exports.list = async (req, res) => {
  try {
    const { status, tecnicoId, clienteId, dataInicio, dataFim } = req.query;
    const where = {};

    if (status) where.status = status;
    if (tecnicoId) where.tecnicoId = parseInt(tecnicoId);
    if (clienteId) where.clienteId = parseInt(clienteId);
    if (dataInicio || dataFim) {
      where.createdAt = {};
      if (dataInicio) where.createdAt.gte = new Date(dataInicio);
      if (dataFim) where.createdAt.lte = new Date(dataFim);
    }

    const chamados = await prisma.chamado.findMany({
      where,
      include: {
        cliente: true,
        tecnico: { select: { id: true, name: true, phone: true } },
        criador: { select: { id: true, name: true } },
        timeline: { orderBy: { createdAt: 'desc' } }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(chamados);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao listar chamados' });
  }
};

exports.create = async (req, res) => {
  try {
    const {
      clienteId, descricao, endereco, cep, dataAgendada,
      prioridade, tecnicoId, valorServico, fotos
    } = req.body;

    // Geocodificar endereço
    const coords = await geocodificarEndereco(endereco);

    // Calcular KM
    let kmIda = 0, kmVolta = 0, valorKm = 0;
    if (coords) {
      const empresaCoords = await geocodificarEndereco(process.env.EMPLOYEE_ADDRESS);
      if (empresaCoords) {
        kmIda = await calcularDistancia(empresaCoords, coords);
        kmVolta = kmIda;
        const valorPorKm = parseFloat(process.env.KM_VALUE || 2.5);
        valorKm = parseFloat(((kmIda + kmVolta) * valorPorKm).toFixed(2));
      }
    }

    const numero = gerarNumeroOS();

    const chamado = await prisma.chamado.create({
      data: {
        numero,
        clienteId: parseInt(clienteId),
        descricao,
        endereco,
        cep,
        lat: coords?.lat || null,
        lng: coords?.lng || null,
        dataAgendada: dataAgendada ? new Date(dataAgendada) : null,
        prioridade: prioridade || 'media',
        tecnicoId: tecnicoId ? parseInt(tecnicoId) : null,
        criadorId: req.user.id,
        kmIda,
        kmVolta,
        valorKm,
        valorServico: parseFloat(valorServico || 0),
        fotos: fotos || [],
        timeline: {
          create: {
            acao: `Chamado criado por ${req.user.name}`,
            usuario: req.user.name
          }
        }
      },
      include: { cliente: true, tecnico: true }
    });

    // Notificar admin
    const notifNum = process.env.NOTIFICATION_NUMBER;
    if (notifNum) {
      await enviarNotificacaoWhatsApp(notifNum,
        `🔔 Novo chamado criado!\n` +
        `OS: ${chamado.numero}\n` +
        `Cliente: ${chamado.cliente.name}\n` +
        `Serviço: ${descricao}\n` +
        `Endereço: ${endereco}\n` +
        `Data: ${dataAgendada ? new Date(dataAgendada).toLocaleString('pt-BR') : 'Não agendado'}`
      );
    }

    res.status(201).json(chamado);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao criar chamado' });
  }
};

exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, tecnicoId, dataAgendada, kmIda, kmVolta, valorServico } = req.body;

    const chamado = await prisma.chamado.update({
      where: { id: parseInt(id) },
      data: {
        status,
        tecnicoId: tecnicoId ? parseInt(tecnicoId) : undefined,
        dataAgendada: dataAgendada ? new Date(dataAgendada) : undefined,
        kmIda: kmIda !== undefined ? parseFloat(kmIda) : undefined,
        kmVolta: kmVolta !== undefined ? parseFloat(kmVolta) : undefined,
        valorServico: valorServico !== undefined ? parseFloat(valorServico) : undefined
      },
      include: { cliente: true, tecnico: true }
    });

    // Adicionar timeline
    if (status) {
      await prisma.timeline.create({
        data: {
          chamadoId: parseInt(id),
          acao: `Status alterado para: ${status} por ${req.user.name}`,
          usuario: req.user.name
        }
      });
    }

    res.json(chamado);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao atualizar chamado' });
  }
};

exports.getById = async (req, res) => {
  try {
    const { id } = req.params;
    const chamado = await prisma.chamado.findUnique({
      where: { id: parseInt(id) },
      include: {
        cliente: true,
        tecnico: true,
        criador: true,
        timeline: { orderBy: { createdAt: 'desc' } }
      }
    });

    if (!chamado) return res.status(404).json({ error: 'Chamado não encontrado' });
    res.json(chamado);
  } catch (err) {
    res.status(500).json({ error: 'Erro ao buscar chamado' });
  }
};

exports.delete = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.chamado.delete({ where: { id: parseInt(id) } });
    res.json({ message: 'Chamado removido' });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao remover chamado' });
  }
};

exports.dashboard = async (req, res) => {
  try {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const inicioSemana = new Date(hoje);
    inicioSemana.setDate(hoje.getDate() - hoje.getDay());
    const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);

    const [totalHoje, totalSemana, totalMes, porStatus, porTecnico, kmTotal] = await Promise.all([
      prisma.chamado.count({ where: { createdAt: { gte: hoje } } }),
      prisma.chamado.count({ where: { createdAt: { gte: inicioSemana } } }),
      prisma.chamado.count({ where: { createdAt: { gte: inicioMes } } }),
      prisma.chamado.groupBy({ by: ['status'], _count: { id: true } }),
      prisma.chamado.groupBy({ by: ['tecnicoId'], _count: { id: true } }),
      prisma.chamado.aggregate({ _sum: { kmIda: true, kmVolta: true } })
    ]);

    res.json({
      totalHoje,
      totalSemana,
      totalMes,
      porStatus,
      porTecnico,
      kmTotal: (kmTotal._sum.kmIda || 0) + (kmTotal._sum.kmVolta || 0)
    });
  } catch (err) {
    res.status(500).json({ error: 'Erro no dashboard' });
  }
};

exports.exportarWhatsApp = async (req, res) => {
  try {
    const { id } = req.params;
    const { numero } = req.body;

    const chamado = await prisma.chamado.findUnique({
      where: { id: parseInt(id) },
      include: { cliente: true, tecnico: true }
    });

    if (!chamado) return res.status(404).json({ error: 'Chamado não encontrado' });

    const mensagem = 
      `📋 *${chamado.numero} - Resumo do Chamado*\n\n` +
      `👤 *Cliente:* ${chamado.cliente.name}\n` +
      `📍 *Endereço:* ${chamado.endereco}\n` +
      `📅 *Data/Hora:* ${chamado.dataAgendada ? new Date(chamado.dataAgendada).toLocaleString('pt-BR') : 'Não agendado'}\n` +
      `🔧 *Serviço:* ${chamado.descricao}\n` +
      `🚗 *KM Ida:* ${chamado.kmIda}km | *Volta:* ${chamado.kmVolta}km\n` +
      `💰 *Valor Serviço:* R$ ${chamado.valorServico.toFixed(2)}\n` +
      `💵 *Valor KM:* R$ ${chamado.valorKm.toFixed(2)}\n` +
      `📊 *Status:* ${chamado.status.toUpperCase()}`;

    const result = await enviarNotificacaoWhatsApp(numero, mensagem);
    res.json({ success: true, result });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao exportar' });
  }
};
