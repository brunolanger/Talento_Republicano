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
import { CheckCircle2, Database } from 'lucide-react';

const MainLayout: React.FC = () => {
  const { user } = useAuth();
  const [currentTab, setCurrentTab] = useState<string>('candidate');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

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
    <div className="min-h-screen flex flex-col bg-republicano-light text-slate-800">
      {/* Barra de Navegación Institucional */}
      <Navbar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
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

      {/* Pie de Página Oficial (Dark Navy #1a1449) */}
      <footer className="bg-republicano-navy text-white border-t-4 border-republicano-red pt-10 pb-8 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-8 border-b border-white/10">
            {/* Logo en blanco */}
            <div className="flex items-center gap-4">
              <img 
                src="/logo-republicano-blanco.svg" 
                alt="Partido Republicano" 
                className="h-10 w-auto"
              />
              <div className="pl-4 border-l border-white/20">
                <span className="block text-xs font-bold font-condensed tracking-wider uppercase text-slate-300">
                  Talento Republicano
                </span>
                <span className="block text-[11px] text-slate-400 font-medium">
                  Red Curricular y Selección Profesional
                </span>
              </div>
            </div>

            {/* Enlaces y Transparencia */}
            <div className="flex items-center gap-6 text-xs font-condensed tracking-wider uppercase font-semibold text-slate-300">
              <a 
                href="https://partidorepublicanodechile.cl" 
                target="_blank" 
                rel="noreferrer"
                className="hover:text-white transition-colors"
              >
                Sitio Oficial
              </a>
              <a 
                href="https://partidorepublicanodechile.cl/nosotros/principios/" 
                target="_blank" 
                rel="noreferrer"
                className="hover:text-white transition-colors"
              >
                Principios
              </a>
              <a 
                href="https://partidorepublicanodechile.cl/unete/" 
                target="_blank" 
                rel="noreferrer"
                className="bg-republicano-red hover:bg-republicano-crimson text-white px-3.5 py-1.5 rounded-full transition-colors font-bold"
              >
                Hazte Militante
              </a>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400 font-medium">
            <p>
              © {new Date().getFullYear()} Partido Republicano de Chile. Todos los derechos reservados.
            </p>

            <div className="flex items-center gap-2">
              {isSupabaseConfigured ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-900/60 text-emerald-300 border border-emerald-500/30 text-[11px] font-bold font-condensed tracking-wider uppercase">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Supabase Live</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-slate-300 border border-white/15 text-[11px] font-bold font-condensed tracking-wider uppercase">
                  <Database className="w-3.5 h-3.5 text-republicano-red" />
                  <span>Modo Local Semilla</span>
                </span>
              )}
            </div>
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
