import React, { useState, useEffect, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthService } from './services/authService';
import { Navbar } from './components/layout/Navbar';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { LoginForm } from './components/auth/LoginForm';
import { RegisterForm } from './components/auth/RegisterForm';
import { ChangePasswordModal } from './components/auth/ChangePasswordModal';
import { PasswordRecoveryModal } from './components/auth/PasswordRecoveryModal';
import { ResetPasswordModal } from './components/auth/ResetPasswordModal';
import { CandidatePortal } from './components/candidate/CandidatePortal';
import { AdminView } from './components/admin/AdminView';
import { RecruiterDashboard } from './components/recruiter/RecruiterDashboard';
import { RecruiterStatisticsView } from './components/admin/RecruiterStatisticsView';
import { Alert } from './components/common/Alert';
import { usePrintGuard } from './hooks/usePrintGuard';
import { isStatisticsAdmin } from './utils/userSecurity';
import { extractResetTokenFromSearch } from './utils/passwordRecovery';

const MainLayout: React.FC = () => {
  const { user } = useAuth();
  const [currentTab, setCurrentTab] = useState<string>('candidate');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [printBlockedNotice, setPrintBlockedNotice] = useState<boolean>(false);
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [recoveryModalState, setRecoveryModalState] = useState<{ open: boolean; initialRut: string }>({
    open: false,
    initialRut: '',
  });

  // Detectar enlace de recuperación (?reset_token=...) y limpiar la URL para evitar fugas en historial/Referer
  useEffect(() => {
    const token = extractResetTokenFromSearch(window.location.search);
    if (token) {
      setResetToken(token);
      const url = new URL(window.location.href);
      url.searchParams.delete('reset_token');
      window.history.replaceState({}, document.title, url.pathname + url.search + url.hash);
    }
  }, []);

  const handleBlockedPrintAttempt = useCallback(() => {
    setPrintBlockedNotice(true);
  }, []);

  usePrintGuard(handleBlockedPrintAttempt);

  useEffect(() => {
    if (!printBlockedNotice) return;
    const timer = setTimeout(() => setPrintBlockedNotice(false), 6000);
    return () => clearTimeout(timer);
  }, [printBlockedNotice]);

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
    // Estadísticas exclusivas para Administradores autorizados (13961491-7 y 15486597-7)
    if (tab === 'statistics' && !isStatisticsAdmin(user)) {
      setCurrentTab(getDefaultTab());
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
        {printBlockedNotice && (
          <div className="mb-6">
            <Alert
              type="warning"
              title="Impresión directa deshabilitada"
              message="La impresión desde el navegador o mediante atajos de teclado está deshabilitada. Para imprimir su currículum en formato minimalista, utilice el botón 'Imprimir CV' dentro de Mi Ficha."
              onClose={() => setPrintBlockedNotice(false)}
            />
          </div>
        )}

        {!user ? (
          <div className="py-6 sm:py-12 flex flex-col items-center">
            {authMode === 'login' ? (
              <LoginForm
                onSwitchToRegister={() => setAuthMode('register')}
                onOpenRecovery={initialRut => setRecoveryModalState({ open: true, initialRut })}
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

            {currentTab === 'statistics' && isStatisticsAdmin(user) && (
              <ProtectedRoute allowedRoles={['Administrador']}>
                <RecruiterStatisticsView />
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
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-blue-200 font-medium">
            <p>
              © {new Date().getFullYear()} Partido Republicano de Chile. Todos los derechos reservados.
            </p>
          </div>
        </div>
      </footer>

      {/* Modales globales de Recuperación de Clave */}
      <PasswordRecoveryModal
        isOpen={recoveryModalState.open}
        initialRut={recoveryModalState.initialRut}
        onClose={() => setRecoveryModalState(prev => ({ ...prev, open: false }))}
      />

      <ResetPasswordModal
        token={resetToken}
        onClose={() => setResetToken(null)}
        onRequestNewRecovery={() => setRecoveryModalState({ open: true, initialRut: '' })}
      />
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
