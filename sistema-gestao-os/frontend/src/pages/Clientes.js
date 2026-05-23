import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { clienteAPI } from '../services/api';
import { Search, Plus, Phone, MapPin, Trash2, Edit2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Clientes() {
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '', cep: '', cpfCnpj: '' });

  useEffect(() => { loadData(); }, [search]);

  const loadData = async () => {
    try {
      const res = await clienteAPI.list(search);
      setClientes(res.data);
    } catch (err) {
      toast.error('Erro ao carregar clientes');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await clienteAPI.update(editing.id, form);
        toast.success('Cliente atualizado!');
      } else {
        await clienteAPI.create(form);
        toast.success('Cliente criado!');
      }
      setShowModal(false);
      setEditing(null);
      setForm({ name: '', phone: '', email: '', address: '', cep: '', cpfCnpj: '' });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Tem certeza?')) return;
    try {
      await clienteAPI.delete(id);
      toast.success('Cliente removido');
      loadData();
    } catch (err) {
      toast.error('Erro ao remover');
    }
  };

  const handleEdit = (c) => {
    setEditing(c);
    setForm({ name: c.name, phone: c.phone, email: c.email || '', address: c.address || '', cep: c.cep || '', cpfCnpj: c.cpfCnpj || '' });
    setShowModal(true);
  };

  if (loading) return <div className="text-center py-20">Carregando...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Clientes</h1>
        <button onClick={() => { setEditing(null); setForm({ name: '', phone: '', email: '', address: '', cep: '', cpfCnpj: '' }); setShowModal(true); }} className="btn-primary flex items-center gap-2">
          <Plus size={18} /> Novo Cliente
        </button>
      </div>

      <div className="relative">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input type="text" placeholder="Buscar por nome ou telefone..." className="input pl-10" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {clientes.map((c) => (
          <div key={c.id} className="card hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="font-semibold dark:text-white">{c.name}</h3>
                <div className="mt-2 space-y-1 text-sm text-gray-500">
                  <p className="flex items-center gap-1"><Phone size={14} /> {c.phone}</p>
                  {c.address && <p className="flex items-center gap-1"><MapPin size={14} /> {c.address}</p>}
                </div>
                <p className="mt-2 text-xs text-gray-400">{c.chamados?.length || 0} chamado(s)</p>
              </div>
              <div className="flex gap-1">
                <button onClick={() => handleEdit(c)} className="p-2 text-blue-600 hover:bg-blue-50 rounded"><Edit2 size={16} /></button>
                <button onClick={() => handleDelete(c.id)} className="p-2 text-red-600 hover:bg-red-50 rounded"><Trash2 size={16} /></button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-lg w-full">
            <div className="p-6 border-b dark:border-gray-700 flex items-center justify-between">
              <h2 className="text-xl font-bold dark:text-white">{editing ? 'Editar' : 'Novo'} Cliente</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400">X</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div><label className="label">Nome *</label><input className="input" required value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} /></div>
              <div><label className="label">Telefone *</label><input className="input" required value={form.phone} onChange={(e) => setForm({...form, phone: e.target.value})} placeholder="33988833198" /></div>
              <div><label className="label">Email</label><input type="email" className="input" value={form.email} onChange={(e) => setForm({...form, email: e.target.value})} /></div>
              <div><label className="label">Endereco</label><input className="input" value={form.address} onChange={(e) => setForm({...form, address: e.target.value})} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="label">CEP</label><input className="input" value={form.cep} onChange={(e) => setForm({...form, cep: e.target.value})} /></div>
                <div><label className="label">CPF/CNPJ</label><input className="input" value={form.cpfCnpj} onChange={(e) => setForm({...form, cpfCnpj: e.target.value})} /></div>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancelar</button>
                <button type="submit" className="btn-primary">Salvar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}