import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthService } from './services/authService';
import { Navbar } from './components/layout/Navbar';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { LoginForm } from './components/auth/LoginForm';
import { RegisterForm } from './components/auth/RegisterForm';
import { ChangePasswordModal } from './components/auth/ChangePasswordModal';
import { CandidatePortal } from './components/candidate/CandidatePortal';
import { AdminView } from './components/admin/AdminView';
import { RecruiterDashboard } from './components/recruiter/RecruiterDashboard';
import { isSupabaseConfigured } from './services/supabaseClient';
import { CheckCircle2, Database } from 'lucide-react';

const MainLayout: React.FC = () => {
  const { user } = useAuth();
  const [currentTab, setCurrentTab] = useState<string>('candidate');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  const normalizedRole = user?.rol ? AuthService.normalizeRole(user.rol) : null;
  const isCandidateOnly = !user || (normalizedRole !== 'Administrador' && normalizedRole !== 'Reclutador');

  useEffect(() => {
    if (user) {
      const role = AuthService.normalizeRole(user.rol);
      if (role === 'Administrador') {
        setCurrentTab('admin');
      } else if (role === 'Reclutador') {
        setCurrentTab('recruiter');
      } else {
        setCurrentTab('candidate');
      }
    }
  }, [user?.id, user?.rol]);

  const handleSelectTab = (tab: string) => {
    if (tab === 'change-password') {
      setCurrentTab('change-password');
      return;
    }
    if (isCandidateOnly) {
      setCurrentTab('candidate');
      return;
    }
    // Reclutador no tiene acceso a pestaña admin
    if (normalizedRole === 'Reclutador' && tab === 'admin') {
      setCurrentTab('recruiter');
      return;
    }
    setCurrentTab(tab);
  };

  const getDefaultTab = () => {
    if (normalizedRole === 'Administrador') return 'admin';
    if (normalizedRole === 'Reclutador') return 'recruiter';
    return 'candidate';
  };

  return (
    <div className="min-h-screen flex flex-col bg-republicano-light text-slate-800">
      {/* Barra de Navegación Institucional */}
      <Navbar
        currentTab={currentTab}
        onSelectTab={handleSelectTab}
        onOpenLogin={() => setAuthMode('login')}
        onOpenRegister={() => setAuthMode('register')}
      />

      {/* Contenido Principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {!user ? (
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
          <>
            {currentTab === 'change-password' && (
              <ProtectedRoute allowedRoles={['Usuario', 'Administrador', 'Reclutador']}>
                <ChangePasswordModal onClose={() => setCurrentTab(getDefaultTab())} />
              </ProtectedRoute>
            )}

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

      {/* Banner Inferior Oficial (Azul del logo #2b456d con borde superior rojo #ad0e24) */}
      <footer 
        className="footer-republicano text-white pt-8 pb-8 mt-12 shadow-inner"
        style={{ backgroundColor: '#2b456d', borderTop: '4px solid #ad0e24', color: '#ffffff' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pb-6 border-b border-white/20">
            {/* Logo en blanco */}
            <div className="flex items-center gap-4">
              <img 
                src="./logo-republicano-blanco.svg" 
                alt="Partido Republicano" 
                className="h-10 w-auto"
              />
              <div className="pl-4 border-l border-white/25">
                <span className="block text-xs font-bold font-condensed tracking-wider uppercase text-white">
                  Repositorio de Talento
                </span>
                <span className="block text-[11px] text-blue-100 font-medium">
                  Red Curricular de Talento
                </span>
              </div>
            </div>

            {/* Estado de Conexión */}
            <div className="flex items-center gap-2">
              {isSupabaseConfigured ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-400/40 text-[11px] font-bold font-condensed tracking-wider uppercase shadow-sm">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Supabase Live</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-white border border-white/20 text-[11px] font-bold font-condensed tracking-wider uppercase">
                  <Database className="w-3.5 h-3.5 text-red-300" />
                  <span>Modo Local Semilla</span>
                </span>
              )}
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-blue-200 font-medium">
            <p>
              © {new Date().getFullYear()} Partido Republicano de Chile. Todos los derechos reservados.
            </p>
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
