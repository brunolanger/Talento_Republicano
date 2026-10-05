import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Lock, User, AlertCircle, ArrowRight, KeyRound } from 'lucide-react';

interface LoginFormProps {
  onSuccess?: () => void;
  onSwitchToRegister?: () => void;
}

export const LoginForm: React.FC<LoginFormProps> = ({
  onSuccess,
  onSwitchToRegister,
}) => {
  const { login, error, clearError, loading } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearError();

    if (!identifier.trim()) {
      setLocalError('Por favor ingrese su usuario o correo electrónico');
      return;
    }
    if (!password) {
      setLocalError('Por favor ingrese su contraseña');
      return;
    }

    try {
      await login({
        identifier: identifier.trim(),
        password,
      });
      if (onSuccess) onSuccess();
    } catch (err: any) {
      // Error manejado en contexto
    }
  };

  const handleQuickFill = (user: string, pass: string) => {
    setIdentifier(user);
    setPassword(pass);
    setLocalError(null);
    clearError();
  };

  return (
    <div className="w-full max-w-md mx-auto bg-white p-8 rounded-2xl shadow-xl border border-slate-200">
      {/* Encabezado */}
      <div className="text-center mb-6">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-blue-50 text-blue-800 mb-3 shadow-inner">
          <KeyRound className="w-6 h-6" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-800 tracking-tight">Iniciar Sesión</h2>
        <p className="text-sm text-slate-500 mt-1">
          Plataforma de Respaldo Curricular
        </p>
      </div>

      {/* Alerta de Error */}
      {(localError || error) && (
        <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-700">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span className="flex-1">{localError || error}</span>
        </div>
      )}

      {/* Formulario */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
            Usuario o Correo
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
              <User className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={identifier}
              onChange={e => setIdentifier(e.target.value)}
              placeholder="Ej: Admin o tu_correo@dominio.cl"
              className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all text-slate-800"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
            Contraseña
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
              <Lock className="w-4 h-4" />
            </span>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all text-slate-800"
              required
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 px-4 bg-blue-800 hover:bg-blue-900 active:bg-blue-950 text-white font-semibold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 group disabled:opacity-50"
        >
          {loading ? (
            <span>Ingresando...</span>
          ) : (
            <>
              <span>Acceder al Sistema</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </>
          )}
        </button>
      </form>

      {/* Sugerencias de Cuentas Semilla */}
      <div className="mt-6 pt-5 border-t border-slate-100">
        <p className="text-xs font-medium text-slate-400 mb-2 uppercase tracking-wider text-center">
          Accesos rápidos de prueba
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleQuickFill('Admin', 'nuevo123')}
            className="px-2.5 py-1.5 text-xs bg-slate-100 hover:bg-blue-50 hover:text-blue-800 text-slate-700 rounded-lg transition-colors border border-slate-200 flex flex-col items-center"
          >
            <span className="font-bold">Administrador</span>
            <span className="text-[11px] text-slate-500">Admin / nuevo123</span>
          </button>
          <button
            type="button"
            onClick={() => handleQuickFill('Reclutador', 'nuevo123')}
            className="px-2.5 py-1.5 text-xs bg-slate-100 hover:bg-blue-50 hover:text-blue-800 text-slate-700 rounded-lg transition-colors border border-slate-200 flex flex-col items-center"
          >
            <span className="font-bold">Reclutador</span>
            <span className="text-[11px] text-slate-500">Reclutador / nuevo123</span>
          </button>
        </div>
      </div>

      {/* Enlace a Registro */}
      {onSwitchToRegister && (
        <div className="mt-5 text-center text-xs text-slate-600">
          ¿No tienes una cuenta de candidato?{' '}
          <button
            type="button"
            onClick={onSwitchToRegister}
            className="font-bold text-blue-800 hover:text-blue-900 underline ml-1"
          >
            Regístrate aquí
          </button>
        </div>
      )}
    </div>
  );
};
