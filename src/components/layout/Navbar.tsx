import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types/auth.types';
import { 
  LogOut, 
  UserCircle, 
  FileText, 
  Users, 
  BarChart3, 
  ShieldCheck, 
  Sparkles 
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
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo y Marca */}
          <div 
            onClick={() => onSelectTab(user?.rol === 'Administrador' ? 'admin' : user?.rol === 'Reclutador' ? 'recruiter' : 'candidate')}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-900 to-blue-800 flex items-center justify-center text-white font-black text-xl shadow-md border-b-2 border-red-600">
              <span className="text-white text-lg">🇨🇱</span>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-lg font-black tracking-tight text-blue-950">
                  TALENTO
                </span>
                <span className="text-lg font-black tracking-tight text-red-600">
                  REPUBLICANO
                </span>
              </div>
              <p className="text-[10px] font-medium text-slate-400 tracking-wider uppercase -mt-1">
                Respaldo Curricular
              </p>
            </div>
          </div>

          {/* Navegación central según rol */}
          {user && (
            <nav className="hidden md:flex items-center space-x-1">
              {user.rol === 'Usuario' && (
                <button
                  onClick={() => onSelectTab('candidate')}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-all ${
                    currentTab === 'candidate'
                      ? 'bg-blue-50 text-blue-800 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  <span>Mi Currículum</span>
                </button>
              )}

              {user.rol === 'Administrador' && (
                <>
                  <button
                    onClick={() => onSelectTab('admin')}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-all ${
                      currentTab === 'admin'
                        ? 'bg-blue-50 text-blue-800 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    <span>Administración General</span>
                  </button>
                  <button
                    onClick={() => onSelectTab('recruiter')}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-all ${
                      currentTab === 'recruiter'
                        ? 'bg-blue-50 text-blue-800 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    <BarChart3 className="w-4 h-4" />
                    <span>Vista Reclutador</span>
                  </button>
                  <button
                    onClick={() => onSelectTab('candidate')}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-all ${
                      currentTab === 'candidate'
                        ? 'bg-blue-50 text-blue-800 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    <FileText className="w-4 h-4" />
                    <span>Mi Ficha Personal</span>
                  </button>
                </>
              )}

              {user.rol === 'Reclutador' && (
                <>
                  <button
                    onClick={() => onSelectTab('recruiter')}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-all ${
                      currentTab === 'recruiter'
                        ? 'bg-blue-50 text-blue-800 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    <BarChart3 className="w-4 h-4" />
                    <span>Dashboard Reclutador</span>
                  </button>
                  <button
                    onClick={() => onSelectTab('candidate')}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-all ${
                      currentTab === 'candidate'
                        ? 'bg-blue-50 text-blue-800 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    <FileText className="w-4 h-4" />
                    <span>Mi Ficha Personal</span>
                  </button>
                </>
              )}
            </nav>
          )}

          {/* Menú de Usuario y Switcher de Prueba */}
          <div className="flex items-center gap-3">
            {/* Switcher de Roles para testing rápido */}
            <div className="hidden lg:flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs">
              <span className="text-slate-400 px-1.5 flex items-center gap-1 font-medium">
                <Sparkles className="w-3 h-3 text-amber-500" /> Rol Demo:
              </span>
              <button
                onClick={() => {
                  switchDemoRole('Usuario');
                  onSelectTab('candidate');
                }}
                className={`px-2 py-1 rounded-lg font-medium transition-all ${
                  user?.rol === 'Usuario' ? 'bg-white shadow-sm text-blue-700 font-bold' : 'text-slate-600 hover:text-slate-900'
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
                className={`px-2 py-1 rounded-lg font-medium transition-all ${
                  user?.rol === 'Administrador' ? 'bg-white shadow-sm text-red-700 font-bold' : 'text-slate-600 hover:text-slate-900'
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
                className={`px-2 py-1 rounded-lg font-medium transition-all ${
                  user?.rol === 'Reclutador' ? 'bg-white shadow-sm text-amber-700 font-bold' : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Cambiar a rol Reclutador"
              >
                Reclutador
              </button>
            </div>

            {user ? (
              <div className="flex items-center gap-3 pl-2 border-l border-slate-200">
                <div className="text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <span className="text-sm font-bold text-slate-800 leading-none">
                      {user.username}
                    </span>
                    <Badge variant={getRoleBadgeVariant(user.rol)} size="sm">
                      {user.rol}
                    </Badge>
                  </div>
                  <span className="text-[11px] text-slate-400 block mt-0.5 leading-none">
                    {user.email}
                  </span>
                </div>

                <button
                  onClick={logout}
                  className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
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
                  className="px-3.5 py-2 text-sm font-semibold text-slate-700 hover:text-blue-800 transition-colors"
                >
                  Iniciar Sesión
                </button>
                <button
                  onClick={onOpenRegister}
                  className="px-4 py-2 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-xl shadow-sm transition-all"
                >
                  Registrarse
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
