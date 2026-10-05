import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/layout/Navbar';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { LoginForm } from './components/auth/LoginForm';
import { RegisterForm } from './components/auth/RegisterForm';
import { CandidatePortal } from './components/candidate/CandidatePortal';
import { AdminView } from './components/admin/AdminView';
import { RecruiterDashboard } from './components/recruiter/RecruiterDashboard';
import { isSupabaseConfigured } from './services/supabaseClient';
import { ShieldCheck, Database, CheckCircle2, AlertTriangle } from 'lucide-react';

const MainLayout: React.FC = () => {
  const { user } = useAuth();
  const [currentTab, setCurrentTab] = useState<string>('candidate');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  // Ajustar tab inicial según rol del usuario al ingresar
  useEffect(() => {
    if (user) {
      if (user.rol === 'Administrador') {
        setCurrentTab('admin');
      } else if (user.rol === 'Reclutador') {
        setCurrentTab('recruiter');
      } else {
        setCurrentTab('candidate');
      }
    }
  }, [user?.id, user?.rol]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      {/* Barra de Navegación */}
      <Navbar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        onOpenLogin={() => setAuthMode('login')}
        onOpenRegister={() => setAuthMode('register')}
      />

      {/* Contenido Principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!user ? (
          // Vista para usuarios no autenticados (Login / Registro)
          <div className="py-6 sm:py-12 flex flex-col items-center">
            {authMode === 'login' ? (
              <LoginForm
                onSwitchToRegister={() => setAuthMode('register')}
              />
            ) : (
              <RegisterForm
                onSwitchToLogin={() => setAuthMode('login')}
              />
            )}
          </div>
        ) : (
          // Vistas autenticadas según pestaña
          <>
            {currentTab === 'candidate' && (
              <ProtectedRoute allowedRoles={['Usuario', 'Administrador', 'Reclutador']}>
                <CandidatePortal />
              </ProtectedRoute>
            )}

            {currentTab === 'admin' && (
              <ProtectedRoute allowedRoles={['Administrador']}>
                <AdminView />
              </ProtectedRoute>
            )}

            {currentTab === 'recruiter' && (
              <ProtectedRoute allowedRoles={['Reclutador', 'Administrador']}>
                <RecruiterDashboard />
              </ProtectedRoute>
            )}
          </>
        )}
      </main>

      {/* Pie de Página */}
      <footer className="bg-white border-t border-slate-200 py-6 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-black text-blue-950 tracking-tight">TALENTO REPUBLICANO</span>
            <span>•</span>
            <span>Plataforma de Respaldo Curricular y Selección</span>
          </div>

          <div className="flex items-center gap-2">
            {isSupabaseConfigured ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium text-[11px]">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Supabase Conectado</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-blue-800 border border-blue-200 font-medium text-[11px]" title="Al ingresar la VITE_SUPABASE_ANON_KEY en .env se conectará en vivo">
                <Database className="w-3.5 h-3.5 text-blue-700" />
                <span>Modo Local / Semilla Activo (Listo para Anon Key)</span>
              </span>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <MainLayout />
    </AuthProvider>
  );
}
