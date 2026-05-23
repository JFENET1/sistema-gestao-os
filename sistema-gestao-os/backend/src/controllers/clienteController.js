const prisma = require('../config/database');

exports.list = async (req, res) => {
  try {
    const { search } = req.query;
    const where = search ? {
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } }
      ]
    } : {};

    const clientes = await prisma.cliente.findMany({
      where,
      include: { chamados: { orderBy: { createdAt: 'desc' }, take: 5 } },
      orderBy: { name: 'asc' }
    });

    res.json(clientes);
  } catch (err) {
    res.status(500).json({ error: 'Erro ao listar clientes' });
  }
};

exports.create = async (req, res) => {
  try {
    const { name, phone, email, address, cep, cpfCnpj } = req.body;

    const existing = await prisma.cliente.findUnique({ where: { phone } });
    if (existing) return res.status(400).json({ error: 'Telefone já cadastrado' });

    const cliente = await prisma.cliente.create({
      data: { name, phone, email, address, cep, cpfCnpj }
    });

    res.status(201).json(cliente);
  } catch (err) {
    res.status(500).json({ error: 'Erro ao criar cliente' });
  }
};

exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const cliente = await prisma.cliente.update({
      where: { id: parseInt(id) },
      data: req.body
    });
    res.json(cliente);
  } catch (err) {
    res.status(500).json({ error: 'Erro ao atualizar cliente' });
  }
};

exports.delete = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.cliente.delete({ where: { id: parseInt(id) } });
    res.json({ message: 'Cliente removido' });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao remover cliente' });
  }
};

exports.getByPhone = async (req, res) => {
  try {
    const { phone } = req.params;
    const cliente = await prisma.cliente.findUnique({ where: { phone } });
    res.json(cliente);
  } catch (err) {
    res.status(500).json({ error: 'Erro ao buscar cliente' });
  }
};
