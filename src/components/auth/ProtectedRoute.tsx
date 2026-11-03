import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types/auth.types';
import { AuthService } from '../../services/authService';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { ShieldAlert } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
  onRequireLogin?: () => void;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
  onRequireLogin,
}) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <LoadingSpinner message="Verificando credenciales y permisos..." />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto my-12 p-8 bg-white border border-slate-200 rounded-2xl shadow-sm text-center">
        <div className="w-12 h-12 bg-blue-50 text-blue-800 rounded-full flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h3 className="text-xl font-bold text-slate-800 mb-2">Acceso Requerido</h3>
        <p className="text-sm text-slate-600 mb-6">
          Debe iniciar sesión para acceder a este módulo del sistema.
        </p>
        <button
          onClick={onRequireLogin}
          className="w-full py-2.5 px-4 bg-blue-800 hover:bg-blue-900 text-white font-medium rounded-xl transition-colors shadow-sm"
        >
          Ir a Iniciar Sesión
        </button>
      </div>
    );
  }

  const normalizedUserRole = AuthService.normalizeRole(user.rol);
  if (allowedRoles && !allowedRoles.includes(normalizedUserRole)) {
    return (
      <div className="max-w-lg mx-auto my-12 p-8 bg-white border border-rose-200 rounded-2xl shadow-sm text-center">
        <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h3 className="text-xl font-bold text-slate-800 mb-2">Acceso No Autorizado</h3>
        <p className="text-sm text-slate-600 mb-4">
          Su rol actual (<span className="font-semibold text-rose-700">{user.rol}</span>) no cuenta con los permisos necesarios para visualizar este panel.
        </p>
        <p className="text-xs text-slate-400">
          Roles autorizados para este módulo: {allowedRoles.join(', ')}
        </p>
      </div>
    );
  }

  return <>{children}</>;
};
