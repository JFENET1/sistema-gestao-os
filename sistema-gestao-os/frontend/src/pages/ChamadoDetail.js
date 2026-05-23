import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { chamadoAPI } from '../services/api';
import { ArrowLeft, MapPin, Phone, Calendar, Truck, DollarSign, Send, Clock } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ChamadoDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [chamado, setChamado] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState({});
  const [whatsappNum, setWhatsappNum] = useState('');

  useEffect(() => { loadChamado(); }, [id]);

  const loadChamado = async () => {
    try {
      const res = await chamadoAPI.getById(id);
      setChamado(res.data);
      setForm({
        status: res.data.status,
        kmIda: res.data.kmIda,
        kmVolta: res.data.kmVolta,
        valorServico: res.data.valorServico,
        valorKm: res.data.valorKm
      });
      setWhatsappNum(res.data.cliente?.phone || '');
    } catch (err) {
      toast.error('Erro ao carregar chamado');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async () => {
    try {
      await chamadoAPI.update(id, form);
      toast.success('Chamado atualizado!');
      setEditMode(false);
      loadChamado();
    } catch (err) {
      toast.error('Erro ao atualizar');
    }
  };

  const handleExportWhatsApp = async () => {
    if (!whatsappNum) { toast.error('Informe o numero'); return; }
    try {
      await chamadoAPI.exportarWhatsApp(id, whatsappNum);
      toast.success('Resumo enviado por WhatsApp!');
    } catch (err) {
      toast.error('Erro ao enviar');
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

  if (loading) return <div className="text-center py-20">Carregando...</div>;
  if (!chamado) return <div className="text-center py-20">Chamado nao encontrado</div>;

  return (
    <div className="space-y-6">
      <button onClick={() => navigate('/chamados')} className="flex items-center gap-2 text-gray-600 hover:text-gray-900">
        <ArrowLeft size={18} /> Voltar
      </button>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Info Principal */}
        <div className="flex-1 space-y-6">
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="text-2xl font-bold dark:text-white">{chamado.numero}</h1>
                <span className={`badge ${getStatusBadge(chamado.status)} mt-2`}>{chamado.status.replace('_', ' ')}</span>
              </div>
              <button onClick={() => setEditMode(!editMode)} className="btn-secondary">
                {editMode ? 'Cancelar' : 'Editar'}
              </button>
            </div>

            {editMode ? (
              <div className="space-y-4">
                <div><label className="label">Status</label>
                  <select className="input" value={form.status} onChange={(e) => setForm({...form, status: e.target.value})}>
                    <option value="aberto">Aberto</option><option value="agendado">Agendado</option>
                    <option value="em_andamento">Em Andamento</option><option value="pausado">Pausado</option>
                    <option value="concluido">Concluido</option><option value="cancelado">Cancelado</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="label">KM Ida</label><input type="number" step="0.1" className="input" value={form.kmIda} onChange={(e) => setForm({...form, kmIda: e.target.value})} /></div>
                  <div><label className="label">KM Volta</label><input type="number" step="0.1" className="input" value={form.kmVolta} onChange={(e) => setForm({...form, kmVolta: e.target.value})} /></div>
                </div>
                <div><label className="label">Valor Servico (R$)</label><input type="number" step="0.01" className="input" value={form.valorServico} onChange={(e) => setForm({...form, valorServico: e.target.value})} /></div>
                <button onClick={handleUpdate} className="btn-primary w-full">Salvar Alteracoes</button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-start gap-3"><MapPin size={18} className="text-gray-400 mt-1" /><div><p className="text-sm text-gray-500">Endereco</p><p className="dark:text-white">{chamado.endereco}</p></div></div>
                <div className="flex items-start gap-3"><Calendar size={18} className="text-gray-400 mt-1" /><div><p className="text-sm text-gray-500">Agendamento</p><p className="dark:text-white">{chamado.dataAgendada ? new Date(chamado.dataAgendada).toLocaleString('pt-BR') : 'Nao agendado'}</p></div></div>
                <div className="flex items-start gap-3"><Truck size={18} className="text-gray-400 mt-1" /><div><p className="text-sm text-gray-500">KM</p><p className="dark:text-white">Ida: {chamado.kmIda}km | Volta: {chamado.kmVolta}km | Total: {chamado.kmIda + chamado.kmVolta}km</p></div></div>
                <div className="flex items-start gap-3"><DollarSign size={18} className="text-gray-400 mt-1" /><div><p className="text-sm text-gray-500">Valores</p><p className="dark:text-white">Servico: R$ {chamado.valorServico.toFixed(2)} | KM: R$ {chamado.valorKm.toFixed(2)} | Total: R$ {(chamado.valorServico + chamado.valorKm).toFixed(2)}</p></div></div>
              </div>
            )}
          </div>

          {/* Timeline */}
          <div className="card">
            <h3 className="text-lg font-semibold mb-4 dark:text-white">Historico</h3>
            <div className="space-y-3">
              {chamado.timeline?.map((t) => (
                <div key={t.id} className="flex gap-3 pb-3 border-b dark:border-gray-700 last:border-0">
                  <Clock size={16} className="text-gray-400 mt-1" />
                  <div>
                    <p className="text-sm dark:text-gray-300">{t.acao}</p>
                    <p className="text-xs text-gray-500">{new Date(t.createdAt).toLocaleString('pt-BR')}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="w-full lg:w-80 space-y-6">
          <div className="card">
            <h3 className="text-lg font-semibold mb-4 dark:text-white">Cliente</h3>
            <div className="space-y-2">
              <p className="font-medium dark:text-white">{chamado.cliente?.name}</p>
              <p className="text-sm text-gray-500 flex items-center gap-1"><Phone size={14} /> {chamado.cliente?.phone}</p>
              <p className="text-sm text-gray-500">{chamado.cliente?.email}</p>
            </div>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold mb-4 dark:text-white">Enviar por WhatsApp</h3>
            <input className="input mb-3" placeholder="Numero (ex: 33988833198)" value={whatsappNum} onChange={(e) => setWhatsappNum(e.target.value)} />
            <button onClick={handleExportWhatsApp} className="btn-success w-full flex items-center justify-center gap-2">
              <Send size={16} /> Enviar Resumo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}