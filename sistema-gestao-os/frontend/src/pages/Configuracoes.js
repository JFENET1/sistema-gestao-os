import React, { useEffect, useState } from 'react';
import { configAPI, authAPI } from '../services/api';
import { Bot, Users, Settings, MessageSquare, Activity } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Configuracoes() {
  const [botStatus, setBotStatus] = useState({ enabled: false, status: 'desconhecido' });
  const [botLogs, setBotLogs] = useState([]);
  const [users, setUsers] = useState([]);
  const [showUserModal, setShowUserModal] = useState(false);
  const [userForm, setUserForm] = useState({ name: '', email: '', password: '', role: 'operador', phone: '' });
  const [activeTab, setActiveTab] = useState('bot');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [botRes, logsRes, usersRes] = await Promise.all([
        configAPI.botStatus(),
        configAPI.botLogs(),
        authAPI.listUsers()
      ]);
      setBotStatus(botRes.data);
      setBotLogs(logsRes.data);
      setUsers(usersRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  const toggleBot = async () => {
    try {
      await configAPI.toggleBot(!botStatus.enabled);
      toast.success(`Bot ${!botStatus.enabled ? 'ativado' : 'desativado'}!`);
      loadData();
    } catch (err) {
      toast.error('Erro');
    }
  };

  const createUser = async (e) => {
    e.preventDefault();
    try {
      await authAPI.register(userForm);
      toast.success('Usuario criado!');
      setShowUserModal(false);
      setUserForm({ name: '', email: '', password: '', role: 'operador', phone: '' });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro');
    }
  };

  const updateUserStatus = async (id, active) => {
    try {
      await authAPI.updateUser(id, { active });
      toast.success('Usuario atualizado');
      loadData();
    } catch (err) {
      toast.error('Erro');
    }
  };

  const tabs = [
    { id: 'bot', label: 'Bot WhatsApp', icon: Bot },
    { id: 'users', label: 'Usuarios', icon: Users },
    { id: 'logs', label: 'Logs do Bot', icon: MessageSquare },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Configuracoes</h1>

      <div className="flex gap-2 border-b dark:border-gray-700">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-colors ${activeTab === tab.id ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            >
              <Icon size={18} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'bot' && (
        <div className="card space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold dark:text-white">Status do Bot WhatsApp</h3>
              <p className="text-sm text-gray-500">Conexao: {botStatus.status}</p>
            </div>
            <button onClick={toggleBot} className={`btn-${botStatus.enabled ? 'danger' : 'success'}`}>
              {botStatus.enabled ? 'Desligar Bot' : 'Ligar Bot'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-gray-50 dark:bg-gray-700">
              <p className="text-sm text-gray-500">Numero de Notificacao</p>
              <p className="font-medium dark:text-white">{process.env.REACT_APP_NOTIF_NUMBER || '33988833198'}</p>
            </div>
            <div className="p-4 rounded-lg bg-gray-50 dark:bg-gray-700">
              <p className="text-sm text-gray-500">Status Atual</p>
              <p className="font-medium dark:text-white flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${botStatus.status === 'conectado' ? 'bg-green-500' : botStatus.status === 'aguardando_qr' ? 'bg-yellow-500' : 'bg-red-500'}`} />
                {botStatus.status}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800">
            <p className="text-sm text-yellow-800 dark:text-yellow-200">
              <strong>Importante:</strong> O bot usa whatsapp-web.js. No Render (free tier), o bot pode ter limitacoes.
              Recomendamos rodar o bot localmente no PC para melhor estabilidade.
            </p>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => setShowUserModal(true)} className="btn-primary flex items-center gap-2">
              <Users size={18} /> Novo Usuario
            </button>
          </div>
          <div className="card overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Nome</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Email</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Funcao</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Status</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Acoes</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b dark:border-gray-700">
                    <td className="py-3 px-4 dark:text-white">{u.name}</td>
                    <td className="py-3 px-4 text-sm dark:text-gray-300">{u.email}</td>
                    <td className="py-3 px-4 text-sm capitalize dark:text-gray-300">{u.role}</td>
                    <td className="py-3 px-4">
                      <span className={`badge ${u.active ? 'badge-concluido' : 'badge-cancelado'}`}>
                        {u.active ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <button onClick={() => updateUserStatus(u.id, !u.active)} className="text-sm text-blue-600 hover:underline">
                        {u.active ? 'Desativar' : 'Ativar'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'logs' && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-4 dark:text-white">Ultimas Conversas do Bot</h3>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {botLogs.map((log) => (
              <div key={log.id} className="p-3 rounded-lg bg-gray-50 dark:bg-gray-700">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium dark:text-white">{log.phone}</span>
                  <span className="text-xs text-gray-500">{new Date(log.createdAt).toLocaleString('pt-BR')}</span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-300"><strong>Cliente:</strong> {log.message}</p>
                {log.response && <p className="text-sm text-blue-600 mt-1"><strong>Bot:</strong> {log.response}</p>}
              </div>
            ))}
            {botLogs.length === 0 && <p className="text-gray-500 text-center">Nenhum log encontrado</p>}
          </div>
        </div>
      )}

      {showUserModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-lg w-full">
            <div className="p-6 border-b dark:border-gray-700 flex items-center justify-between">
              <h2 className="text-xl font-bold dark:text-white">Novo Usuario</h2>
              <button onClick={() => setShowUserModal(false)} className="text-gray-400">X</button>
            </div>
            <form onSubmit={createUser} className="p-6 space-y-4">
              <div><label className="label">Nome *</label><input className="input" required value={userForm.name} onChange={(e) => setUserForm({...userForm, name: e.target.value})} /></div>
              <div><label className="label">Email *</label><input type="email" className="input" required value={userForm.email} onChange={(e) => setUserForm({...userForm, email: e.target.value})} /></div>
              <div><label className="label">Senha *</label><input type="password" className="input" required value={userForm.password} onChange={(e) => setUserForm({...userForm, password: e.target.value})} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="label">Funcao</label><select className="input" value={userForm.role} onChange={(e) => setUserForm({...userForm, role: e.target.value})}><option value="operador">Operador</option><option value="tecnico">Tecnico</option><option value="admin">Administrador</option></select></div>
                <div><label className="label">Telefone</label><input className="input" value={userForm.phone} onChange={(e) => setUserForm({...userForm, phone: e.target.value})} /></div>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setShowUserModal(false)} className="btn-secondary">Cancelar</button>
                <button type="submit" className="btn-primary">Criar Usuario</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}