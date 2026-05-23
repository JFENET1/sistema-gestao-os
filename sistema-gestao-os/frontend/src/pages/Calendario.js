import React, { useEffect, useState } from 'react';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import { chamadoAPI } from '../services/api';
import { Link } from 'react-router-dom';
import { Clock, MapPin, User } from 'lucide-react';

export default function Calendario() {
  const [chamados, setChamados] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const res = await chamadoAPI.list({ status: 'aberto,agendado,em_andamento' });
      setChamados(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getChamadosByDate = (date) => {
    return chamados.filter(c => {
      if (!c.dataAgendada) return false;
      const d = new Date(c.dataAgendada);
      return d.toDateString() === date.toDateString();
    });
  };

  const tileContent = ({ date, view }) => {
    if (view !== 'month') return null;
    const dayChamados = getChamadosByDate(date);
    if (dayChamados.length === 0) return null;
    return (
      <div className="flex justify-center mt-1">
        <div className={`w-2 h-2 rounded-full ${dayChamados.some(c => c.prioridade === 'urgente') ? 'bg-red-500' : dayChamados.some(c => c.prioridade === 'alta') ? 'bg-orange-500' : 'bg-blue-500'}`} />
      </div>
    );
  };

  const selectedChamados = getChamadosByDate(selectedDate);

  if (loading) return <div className="text-center py-20">Carregando...</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Calendario de Agendamentos</h1>

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="card flex-shrink-0">
          <Calendar
            onChange={setSelectedDate}
            value={selectedDate}
            tileContent={tileContent}
            className="border-0 rounded-lg"
          />
        </div>

        <div className="flex-1">
          <div className="card">
            <h3 className="text-lg font-semibold mb-4 dark:text-white">
              Agendamentos para {selectedDate.toLocaleDateString('pt-BR')}
            </h3>
            {selectedChamados.length === 0 ? (
              <p className="text-gray-500 text-center py-8">Nenhum agendamento nesta data</p>
            ) : (
              <div className="space-y-3">
                {selectedChamados.map((c) => (
                  <Link key={c.id} to={`/chamados/${c.id}`} className="block p-4 rounded-lg border dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium text-blue-600">{c.numero}</p>
                        <p className="text-sm dark:text-gray-300 mt-1">{c.descricao}</p>
                        <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                          <span className="flex items-center gap-1"><User size={12} /> {c.cliente?.name}</span>
                          <span className="flex items-center gap-1"><MapPin size={12} /> {c.endereco}</span>
                          <span className="flex items-center gap-1"><Clock size={12} /> {new Date(c.dataAgendada).toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'})}</span>
                        </div>
                      </div>
                      <span className={`badge ${c.prioridade === 'urgente' ? 'badge-cancelado' : c.prioridade === 'alta' ? 'badge-pausado' : 'badge-agendado'}`}>
                        {c.prioridade}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}