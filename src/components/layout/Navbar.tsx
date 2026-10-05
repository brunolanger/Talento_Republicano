import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types/auth.types';
import { 
  LogOut, 
  FileText, 
  Users, 
  BarChart3, 
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { Badge } from '../common/Badge';

interface NavbarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onSelectTab,
  onOpenLogin,
  onOpenRegister,
}) => {
  const { user, logout, switchDemoRole } = useAuth();

  const getRoleBadgeVariant = (rol: UserRole) => {
    switch (rol) {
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
        <div className="flex items-center justify-between h-20">
          {/* Logo Oficial Partido Republicano */}
          <div 
            onClick={() => onSelectTab(user?.rol === 'Administrador' ? 'admin' : user?.rol === 'Reclutador' ? 'recruiter' : 'candidate')}
            className="flex items-center gap-3.5 cursor-pointer group select-none"
          >
            <img 
              src="/logo-republicano.svg" 
              alt="Partido Republicano" 
              className="h-11 w-auto object-contain transition-transform group-hover:scale-[1.02]"
            />
            <div className="hidden sm:block pl-3 border-l-2 border-slate-200">
              <span className="block text-[11px] font-black font-condensed tracking-wider uppercase text-republicano-navy leading-none">
                Plataforma de Selección
              </span>
              <span className="block text-[15px] font-extrabold font-display text-republicano-red tracking-tight leading-tight mt-0.5">
                Talento Republicano
              </span>
            </div>
          </div>

          {/* Navegación central según rol */}
          {user && (
            <nav className="hidden md:flex items-center space-x-1">
              {user.rol === 'Usuario' && (
                <button
                  onClick={() => onSelectTab('candidate')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full font-condensed uppercase tracking-wider text-base font-semibold transition-all cursor-pointer ${
                    currentTab === 'candidate'
                      ? 'btn-republicano-primary text-white shadow-sm'
                      : 'text-slate-600 hover:text-white hover:bg-[#2b456d]'
                  }`}
                  style={currentTab === 'candidate' ? { backgroundColor: '#2b456d', color: '#ffffff' } : {}}
                >
                  <FileText className="w-4 h-4" />
                  <span>Mi Currículum</span>
                </button>
              )}

              {user.rol === 'Administrador' && (
                <>
                  <button
                    onClick={() => onSelectTab('admin')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full font-condensed uppercase tracking-wider text-base font-semibold transition-all cursor-pointer ${
                      currentTab === 'admin'
                        ? 'btn-republicano-primary text-white shadow-sm'
                        : 'text-slate-600 hover:text-white hover:bg-[#2b456d]'
                    }`}
                    style={currentTab === 'admin' ? { backgroundColor: '#2b456d', color: '#ffffff' } : {}}
                  >
                    <Users className="w-4 h-4" />
                    <span>Administración</span>
                  </button>
                  <button
                    onClick={() => onSelectTab('recruiter')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full font-condensed uppercase tracking-wider text-base font-semibold transition-all cursor-pointer ${
                      currentTab === 'recruiter'
                        ? 'btn-republicano-primary text-white shadow-sm'
                        : 'text-slate-600 hover:text-white hover:bg-[#2b456d]'
                    }`}
                    style={currentTab === 'recruiter' ? { backgroundColor: '#2b456d', color: '#ffffff' } : {}}
                  >
                    <BarChart3 className="w-4 h-4" />
                    <span>Reclutamiento</span>
                  </button>
                  <button
                    onClick={() => onSelectTab('candidate')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full font-condensed uppercase tracking-wider text-base font-semibold transition-all cursor-pointer ${
                      currentTab === 'candidate'
                        ? 'btn-republicano-primary text-white shadow-sm'
                        : 'text-slate-600 hover:text-white hover:bg-[#2b456d]'
                    }`}
                    style={currentTab === 'candidate' ? { backgroundColor: '#2b456d', color: '#ffffff' } : {}}
                  >
                    <FileText className="w-4 h-4" />
                    <span>Mi Ficha</span>
                  </button>
                </>
              )}

              {user.rol === 'Reclutador' && (
                <>
                  <button
                    onClick={() => onSelectTab('recruiter')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full font-condensed uppercase tracking-wider text-base font-semibold transition-all cursor-pointer ${
                      currentTab === 'recruiter'
                        ? 'btn-republicano-primary text-white shadow-sm'
                        : 'text-slate-600 hover:text-white hover:bg-[#2b456d]'
                    }`}
                    style={currentTab === 'recruiter' ? { backgroundColor: '#2b456d', color: '#ffffff' } : {}}
                  >
                    <BarChart3 className="w-4 h-4" />
                    <span>Dashboard Reclutador</span>
                  </button>
                  <button
                    onClick={() => onSelectTab('candidate')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full font-condensed uppercase tracking-wider text-base font-semibold transition-all cursor-pointer ${
                      currentTab === 'candidate'
                        ? 'btn-republicano-primary text-white shadow-sm'
                        : 'text-slate-600 hover:text-white hover:bg-[#2b456d]'
                    }`}
                    style={currentTab === 'candidate' ? { backgroundColor: '#2b456d', color: '#ffffff' } : {}}
                  >
                    <FileText className="w-4 h-4" />
                    <span>Mi Ficha</span>
                  </button>
                </>
              )}
            </nav>
          )}

          {/* Menú de Usuario y Switcher de Prueba */}
          <div className="flex items-center gap-3">
            {/* Switcher de Roles para testing rápido */}
            <div className="hidden lg:flex items-center gap-1 bg-republicano-light p-1 rounded-full text-xs border border-slate-200">
              <span className="text-republicano-gray px-2 flex items-center gap-1 font-semibold uppercase tracking-wider font-condensed">
                <Sparkles className="w-3 h-3 text-republicano-red" /> Rol Demo:
              </span>
              <button
                onClick={() => {
                  switchDemoRole('Usuario');
                  onSelectTab('candidate');
                }}
                className={`px-3 py-1 rounded-full font-condensed uppercase tracking-wider text-xs transition-all ${
                  user?.rol === 'Usuario' 
                    ? 'bg-republicano-navy shadow-sm text-white font-bold' 
                    : 'text-republicano-gray hover:text-republicano-navy font-semibold'
                }`}
                title="Cambiar a rol Usuario (Candidato)"
              >
                Candidato
              </button>
              <button
                onClick={() => {
                  switchDemoRole('Administrador');
                  onSelectTab('admin');
                }}
                className={`px-3 py-1 rounded-full font-condensed uppercase tracking-wider text-xs transition-all ${
                  user?.rol === 'Administrador' 
                    ? 'bg-republicano-red shadow-sm text-white font-bold' 
                    : 'text-republicano-gray hover:text-republicano-navy font-semibold'
                }`}
                title="Cambiar a rol Administrador (Admin)"
              >
                Admin
              </button>
              <button
                onClick={() => {
                  switchDemoRole('Reclutador');
                  onSelectTab('recruiter');
                }}
                className={`px-3 py-1 rounded-full font-condensed uppercase tracking-wider text-xs transition-all ${
                  user?.rol === 'Reclutador' 
                    ? 'bg-republicano-blue shadow-sm text-white font-bold' 
                    : 'text-republicano-gray hover:text-republicano-navy font-semibold'
                }`}
                title="Cambiar a rol Reclutador"
              >
                Reclutador
              </button>
            </div>

            {user ? (
              <div className="flex items-center gap-3 pl-3 border-l border-slate-200">
                <div className="text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <span className="text-sm font-bold text-republicano-navy leading-none font-sans">
                      {user.username}
                    </span>
                    <Badge variant={getRoleBadgeVariant(user.rol)} size="sm">
                      {user.rol}
                    </Badge>
                  </div>
                  <span className="text-[11px] text-republicano-gray block mt-0.5 leading-none">
                    {user.email}
                  </span>
                </div>

                <button
                  onClick={logout}
                  className="p-2 text-slate-400 hover:text-republicano-red hover:bg-red-50 rounded-full transition-colors"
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
                <button
                  onClick={onOpenRegister}
                  className="btn-republicano-red px-5 py-2.5 text-sm font-bold uppercase font-condensed tracking-wider text-white rounded-full shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                  style={{ backgroundColor: '#ad0e24', color: '#ffffff' }}
                >
                  <span className="text-white">Postular</span>
                  <ArrowRight className="w-4 h-4 text-white" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
