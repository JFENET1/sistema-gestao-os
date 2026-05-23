import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { chamadoAPI, clienteAPI } from '../services/api';
import { Search, Plus, Phone, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Chamados() {
  const [chamados, setChamados] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');
  const [search, setSearch] = useState('');

  const [form, setForm] = useState({
    clienteId: '', descricao: '', endereco: '', cep: '',
    dataAgendada: '', prioridade: 'media', valorServico: ''
  });

  useEffect(() => { loadData(); }, [filterStatus]);

  const loadData = async () => {
    try {
      const [chamadosRes, clientesRes] = await Promise.all([
        chamadoAPI.list({ status: filterStatus || undefined }),
        clienteAPI.list()
      ]);
      setChamados(chamadosRes.data);
      setClientes(clientesRes.data);
    } catch (err) {
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await chamadoAPI.create(form);
      toast.success('Chamado criado com sucesso!');
      setShowModal(false);
      setForm({ clienteId: '', descricao: '', endereco: '', cep: '', dataAgendada: '', prioridade: 'media', valorServico: '' });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao criar chamado');
    }
  };

  const getStatusBadge = (status) => {
    const classes = {
      aberto: 'badge-aberto', agendado: 'badge-agendado',
      em_andamento: 'badge-em_andamento', pausado: 'badge-pausado',
      concluido: 'badge-concluido', cancelado: 'badge-cancelado'
    };
    return classes[status] || 'badge-aberto';
  };

  const filteredChamados = chamados.filter(c =>
    c.numero.toLowerCase().includes(search.toLowerCase()) ||
    c.cliente?.name?.toLowerCase().includes(search.toLowerCase()) ||
    c.descricao.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="text-center py-20">Carregando...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Chamados / OS</h1>
        <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2">
          <Plus size={18} /> Novo Chamado
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input type="text" placeholder="Buscar..." className="input pl-10" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input w-full sm:w-48" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="">Todos os status</option>
          <option value="aberto">Aberto</option>
          <option value="agendado">Agendado</option>
          <option value="em_andamento">Em Andamento</option>
          <option value="pausado">Pausado</option>
          <option value="concluido">Concluido</option>
          <option value="cancelado">Cancelado</option>
        </select>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">OS</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Cliente</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Servico</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Status</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Prioridade</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Data</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Tecnico</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400"></th>
              </tr>
            </thead>
            <tbody>
              {filteredChamados.map((c) => (
                <tr key={c.id} className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="py-3 px-4 font-medium text-blue-600">
                    <Link to={`/chamados/${c.id}`} className="hover:underline">{c.numero}</Link>
                  </td>
                  <td className="py-3 px-4">
                    <div className="text-sm dark:text-gray-300">{c.cliente?.name}</div>
                    <div className="text-xs text-gray-500 flex items-center gap-1"><Phone size={12} /> {c.cliente?.phone}</div>
                  </td>
                  <td className="py-3 px-4 text-sm dark:text-gray-300 max-w-xs truncate">{c.descricao}</td>
                  <td className="py-3 px-4"><span className={`badge ${getStatusBadge(c.status)}`}>{c.status.replace('_', ' ')}</span></td>
                  <td className="py-3 px-4"><span className="text-xs font-medium capitalize">{c.prioridade}</span></td>
                  <td className="py-3 px-4 text-sm text-gray-500 dark:text-gray-400">
                    {c.dataAgendada ? new Date(c.dataAgendada).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '-'}
                  </td>
                  <td className="py-3 px-4 text-sm dark:text-gray-300">{c.tecnico?.name || '-'}</td>
                  <td className="py-3 px-4"><Link to={`/chamados/${c.id}`} className="text-blue-600 hover:text-blue-800"><ArrowRight size={18} /></Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredChamados.length === 0 && <div className="text-center py-8 text-gray-500">Nenhum chamado encontrado</div>}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b dark:border-gray-700 flex items-center justify-between">
              <h2 className="text-xl font-bold dark:text-white">Novo Chamado</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">X</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="label">Cliente *</label>
                <select className="input" required value={form.clienteId} onChange={(e) => setForm({...form, clienteId: e.target.value})}>
                  <option value="">Selecione...</option>
                  {clientes.map(c => <option key={c.id} value={c.id}>{c.name} - {c.phone}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Descricao do Servico *</label>
                <textarea className="input" rows={3} required value={form.descricao} onChange={(e) => setForm({...form, descricao: e.target.value})} placeholder="Descreva o servico..." />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><label className="label">Endereco *</label><input className="input" required value={form.endereco} onChange={(e) => setForm({...form, endereco: e.target.value})} placeholder="Rua, numero, bairro, cidade" /></div>
                <div><label className="label">CEP</label><input className="input" value={form.cep} onChange={(e) => setForm({...form, cep: e.target.value})} placeholder="00000-000" /></div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><label className="label">Data e Hora</label><input type="datetime-local" className="input" value={form.dataAgendada} onChange={(e) => setForm({...form, dataAgendada: e.target.value})} /></div>
                <div><label className="label">Prioridade</label><select className="input" value={form.prioridade} onChange={(e) => setForm({...form, prioridade: e.target.value})}><option value="baixa">Baixa</option><option value="media">Media</option><option value="alta">Alta</option><option value="urgente">Urgente</option></select></div>
              </div>
              <div><label className="label">Valor do Servico (R$)</label><input type="number" step="0.01" className="input" value={form.valorServico} onChange={(e) => setForm({...form, valorServico: e.target.value})} placeholder="0,00" /></div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancelar</button>
                <button type="submit" className="btn-primary">Criar Chamado</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}