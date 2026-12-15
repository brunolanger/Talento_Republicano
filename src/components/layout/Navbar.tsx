import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types/auth.types';
import { AuthService } from '../../services/authService';
import { 
  LogOut, 
  FileText, 
  Users, 
  BarChart3,
  KeyRound,
  PieChart
} from 'lucide-react';
import { Badge } from '../common/Badge';
import { isStatisticsAdmin } from '../../utils/userSecurity';

interface NavbarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  onOpenLogin: () => void;
  onOpenRegister?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onSelectTab,
  onOpenLogin,
  onOpenRegister,
}) => {
  const { user, logout } = useAuth();
  const normalizedRole = user?.rol ? AuthService.normalizeRole(user.rol) : null;
  const canViewStats = isStatisticsAdmin(user);

  const getRoleBadgeVariant = (rol: UserRole) => {
    const r = AuthService.normalizeRole(rol);
    switch (r) {
      case 'Administrador':
        return 'red';
      case 'Reclutador':
        return 'amber';
      case 'Usuario':
      default:
        return 'blue';
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-republicano-border shadow-xs">
      {/* Barra superior tricolor institucional */}
      <div className="h-1 bg-gradient-to-r from-republicano-navy via-republicano-blue to-republicano-red" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 gap-2">
          {/* Logo Oficial Partido Republicano */}
          <div 
            onClick={() => onSelectTab(normalizedRole === 'Administrador' ? 'admin' : normalizedRole === 'Reclutador' ? 'recruiter' : 'candidate')}
            className="flex items-center gap-3.5 cursor-pointer group select-none shrink-0"
          >
            <img 
              src="./logo-republicano.svg" 
              alt="Partido Republicano" 
              className="h-11 w-auto object-contain transition-transform group-hover:scale-[1.02]"
            />
            <div className="hidden sm:block pl-3 border-l-2 border-slate-200">
              <span className="block text-[11px] font-black font-condensed tracking-wider uppercase text-republicano-navy leading-none">
                Plataforma de Información
              </span>
              <span className="block text-[15px] font-extrabold font-display text-republicano-red tracking-tight leading-tight mt-0.5">
                Repositorio de Talento
              </span>
            </div>
          </div>

          {/* Navegación central según rol */}
          {user && (
            <nav className="flex items-center space-x-1 overflow-x-auto py-1 max-w-full">
              {normalizedRole === 'Usuario' && (
                <button
                  onClick={() => onSelectTab('candidate')}
                  className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-full font-condensed uppercase tracking-wider text-sm sm:text-base font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    currentTab === 'candidate'
                      ? 'btn-republicano-primary text-white shadow-sm'
                      : 'text-slate-600 hover:text-white hover:bg-[#2b456d]'
                  }`}
                  style={currentTab === 'candidate' ? { backgroundColor: '#2b456d', color: '#ffffff' } : {}}
                >
                  <FileText className="w-4 h-4 shrink-0" />
                  <span>Mi Ficha</span>
                </button>
              )}

              {normalizedRole === 'Administrador' && (
                <>
                  <button
                    onClick={() => onSelectTab('admin')}
                    className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-full font-condensed uppercase tracking-wider text-sm sm:text-base font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      currentTab === 'admin'
                        ? 'btn-republicano-primary text-white shadow-sm'
                        : 'text-slate-600 hover:text-white hover:bg-[#2b456d]'
                    }`}
                    style={currentTab === 'admin' ? { backgroundColor: '#2b456d', color: '#ffffff' } : {}}
                  >
                    <Users className="w-4 h-4 shrink-0" />
                    <span>Administración</span>
                  </button>
                  <button
                    onClick={() => onSelectTab('recruiter')}
                    className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-full font-condensed uppercase tracking-wider text-sm sm:text-base font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      currentTab === 'recruiter'
                        ? 'btn-republicano-primary text-white shadow-sm'
                        : 'text-slate-600 hover:text-white hover:bg-[#2b456d]'
                    }`}
                    style={currentTab === 'recruiter' ? { backgroundColor: '#2b456d', color: '#ffffff' } : {}}
                  >
                    <BarChart3 className="w-4 h-4 shrink-0" />
                    <span>Reclutamiento</span>
                  </button>
                  <button
                    onClick={() => onSelectTab('candidate')}
                    className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-full font-condensed uppercase tracking-wider text-sm sm:text-base font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      currentTab === 'candidate'
                        ? 'btn-republicano-primary text-white shadow-sm'
                        : 'text-slate-600 hover:text-white hover:bg-[#2b456d]'
                    }`}
                    style={currentTab === 'candidate' ? { backgroundColor: '#2b456d', color: '#ffffff' } : {}}
                  >
                    <FileText className="w-4 h-4 shrink-0" />
                    <span>Mi Ficha</span>
                  </button>
                </>
              )}

              {normalizedRole === 'Reclutador' && (
                <>
                  <button
                    onClick={() => onSelectTab('recruiter')}
                    className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-full font-condensed uppercase tracking-wider text-sm sm:text-base font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      currentTab === 'recruiter'
                        ? 'btn-republicano-primary text-white shadow-sm'
                        : 'text-slate-600 hover:text-white hover:bg-[#2b456d]'
                    }`}
                    style={currentTab === 'recruiter' ? { backgroundColor: '#2b456d', color: '#ffffff' } : {}}
                  >
                    <BarChart3 className="w-4 h-4 shrink-0" />
                    <span>Reclutamiento</span>
                  </button>
                  <button
                    onClick={() => onSelectTab('candidate')}
                    className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-full font-condensed uppercase tracking-wider text-sm sm:text-base font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      currentTab === 'candidate'
                        ? 'btn-republicano-primary text-white shadow-sm'
                        : 'text-slate-600 hover:text-white hover:bg-[#2b456d]'
                    }`}
                    style={currentTab === 'candidate' ? { backgroundColor: '#2b456d', color: '#ffffff' } : {}}
                  >
                    <FileText className="w-4 h-4 shrink-0" />
                    <span>Mi Ficha</span>
                  </button>
                </>
              )}
            </nav>
          )}

          {/* Menú de Usuario */}
          <div className="flex items-center gap-3">
            {/* Botón de Estadísticas Exclusivo Administradores Autorizados */}
            {canViewStats && (
              <button
                type="button"
                onClick={() => onSelectTab('statistics')}
                className={`flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-2xl font-condensed uppercase tracking-wider text-xs sm:text-sm font-bold border transition-all cursor-pointer shadow-2xs ${
                  currentTab === 'statistics'
                    ? 'bg-republicano-navy text-white border-republicano-navy shadow-sm ring-2 ring-republicano-navy/20'
                    : 'bg-white text-republicano-navy border-slate-200 hover:border-republicano-navy/40 hover:bg-slate-50'
                }`}
                title="Estadísticas de Reclutamiento (Exclusivo Administradores Autorizados)"
                aria-label="Estadísticas de Reclutamiento"
              >
                <PieChart className={`w-4 h-4 ${currentTab === 'statistics' ? 'text-white' : 'text-republicano-red'}`} />
                <span className="hidden sm:inline">Estadísticas</span>
              </button>
            )}

            {user ? (
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <span className="text-sm font-bold text-republicano-navy leading-none font-sans">
                      {user.username}
                    </span>
                    <Badge variant={getRoleBadgeVariant(user.rol)} size="sm">
                      {user.rol}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-end gap-2 mt-1">
                    <button
                      type="button"
                      onClick={() => onSelectTab('change-password')}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold font-condensed uppercase tracking-wider border transition-colors cursor-pointer ${
                        currentTab === 'change-password'
                          ? 'bg-republicano-navy text-white border-republicano-navy'
                          : 'text-republicano-navy bg-republicano-light hover:bg-republicano-navy hover:text-white border-slate-200'
                      }`}
                      title="Cambiar contraseña"
                    >
                      <KeyRound className={`w-3 h-3 ${currentTab === 'change-password' ? 'text-white' : 'text-republicano-red'}`} />
                      <span>Cambiar Contraseña</span>
                    </button>
                    <span className="text-[11px] font-mono text-republicano-gray leading-none">
                      {user.rut ? `RUT: ${user.rut}` : user.email}
                    </span>
                  </div>
                </div>

                <button
                  onClick={logout}
                  className="p-2 text-slate-400 hover:text-republicano-red hover:bg-red-50 rounded-full transition-colors cursor-pointer"
                  title="Cerrar sesión"
                  aria-label="Cerrar sesión"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={onOpenLogin}
                  className="btn-republicano-secondary px-4 py-2 text-sm font-bold uppercase font-condensed tracking-wider rounded-full transition-colors cursor-pointer"
                >
                  Iniciar Sesión
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
