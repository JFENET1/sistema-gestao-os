import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Chamados from './pages/Chamados';
import ChamadoDetail from './pages/ChamadoDetail';
import Clientes from './pages/Clientes';
import Calendario from './pages/Calendario';
import Configuracoes from './pages/Configuracoes';
import Layout from './components/Layout';

function PrivateRoute({ children, requireAdmin }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen">Carregando...</div>;
  if (!user) return <Navigate to="/login" />;
  if (requireAdmin && user.role !== 'admin') return <Navigate to="/" />;
  return children;
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <Toaster position="top-right" />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<PrivateRoute><Layout><Dashboard /></Layout></PrivateRoute>} />
          <Route path="/chamados" element={<PrivateRoute><Layout><Chamados /></Layout></PrivateRoute>} />
          <Route path="/chamados/:id" element={<PrivateRoute><Layout><ChamadoDetail /></Layout></PrivateRoute>} />
          <Route path="/clientes" element={<PrivateRoute><Layout><Clientes /></Layout></PrivateRoute>} />
          <Route path="/calendario" element={<PrivateRoute><Layout><Calendario /></Layout></PrivateRoute>} />
          <Route path="/configuracoes" element={<PrivateRoute requireAdmin><Layout><Configuracoes /></Layout></PrivateRoute>} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;