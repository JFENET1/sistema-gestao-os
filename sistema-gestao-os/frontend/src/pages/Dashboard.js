import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { chamadoAPI } from '../services/api';
import {
  ClipboardList, Clock, CheckCircle, AlertTriangle,
  TrendingUp, MapPin, DollarSign, ArrowRight
} from 'lucide-react';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [recentChamados, setRecentChamados] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [dashRes, chamadosRes] = await Promise.all([
        chamadoAPI.dashboard(),
        chamadoAPI.list({ limit: 5 })
      ]);
      setStats(dashRes.data);
      setRecentChamados(chamadosRes.data.slice(0, 5));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { title: 'Hoje', value: stats?.totalHoje || 0, icon: Clock, color: 'blue' },
    { title: 'Esta Semana', value: stats?.totalSemana || 0, icon: TrendingUp, color: 'green' },
    { title: 'Este Mês', value: stats?.totalMes || 0, icon: ClipboardList, color: 'purple' },
    { title: 'KM Total', value: `${(stats?.kmTotal || 0).toFixed(1)} km`, icon: MapPin, color: 'orange' },
  ];

  const getStatusBadge = (status) => {
    const classes = {
      aberto: 'badge-aberto',
      agendado: 'badge-agendado',
      em_andamento: 'badge-em_andamento',
      pausado: 'badge-pausado',
      concluido: 'badge-concluido',
      cancelado: 'badge-cancelado',
    };
    return classes[status] || 'badge-aberto';
  };

  if (loading) return <div className="text-center py-20">Carregando...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
        <Link to="/chamados/novo" className="btn-primary flex items-center gap-2">
          <ClipboardList size={18} />
          Novo Chamado
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.title} className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{stat.title}</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{stat.value}</p>
                </div>
                <div className={`w-12 h-12 rounded-lg bg-${stat.color}-100 dark:bg-${stat.color}-900 flex items-center justify-center`}>
                  <Icon size={24} className={`text-${stat.color}-600 dark:text-${stat.color}-400`} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Status Breakdown */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4 dark:text-white">Chamados por Status</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {stats?.porStatus?.map((s) => (
            <div key={s.status} className="text-center p-3 rounded-lg bg-gray-50 dark:bg-gray-700">
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{s._count.id}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">{s.status.replace('_', ' ')}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Chamados */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold dark:text-white">Chamados Recentes</h3>
          <Link to="/chamados" className="text-blue-600 text-sm flex items-center gap-1">
            Ver todos <ArrowRight size={16} />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b dark:border-gray-700">
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">OS</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Cliente</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Serviço</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Status</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Data</th>
              </tr>
            </thead>
            <tbody>
              {recentChamados.map((c) => (
                <tr key={c.id} className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="py-3 px-4">
                    <Link to={`/chamados/${c.id}`} className="text-blue-600 font-medium hover:underline">
                      {c.numero}
                    </Link>
                  </td>
                  <td className="py-3 px-4 text-sm dark:text-gray-300">{c.cliente?.name}</td>
                  <td className="py-3 px-4 text-sm dark:text-gray-300 max-w-xs truncate">{c.descricao}</td>
                  <td className="py-3 px-4">
                    <span className={`badge ${getStatusBadge(c.status)}`}>
                      {c.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-500 dark:text-gray-400">
                    {c.dataAgendada ? new Date(c.dataAgendada).toLocaleDateString('pt-BR') : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}