import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Lock, User, AlertCircle, ArrowRight } from 'lucide-react';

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

  const handleQuickFill = async (user: string, pass: string) => {
    setIdentifier(user);
    setPassword(pass);
    setLocalError(null);
    clearError();
    try {
      await login({
        identifier: user,
        password: pass,
      });
      if (onSuccess) onSuccess();
    } catch {
      // Si falla, los campos quedan llenos para que el usuario pueda revisarlos o reintentar
    }
  };

  return (
    <div className="w-full max-w-md mx-auto bg-white p-8 sm:p-10 rounded-3xl shadow-xl border border-republicano-border">
      {/* Encabezado con Logo Oficial */}
      <div className="text-center mb-7">
        <img 
          src="./logo-republicano.svg" 
          alt="Partido Republicano" 
          className="h-12 w-auto mx-auto mb-4"
        />
        <h2 className="text-2xl font-black font-display text-republicano-navy tracking-tight">
          Ingreso a la Plataforma
        </h2>
        <p className="text-xs text-republicano-gray mt-1 font-medium">
          Respaldo Curricular y Repositorio de Talento
        </p>
      </div>

      {/* Alerta de Error */}
      {(localError || error) && (
        <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-2.5 text-xs text-rose-700">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span className="flex-1">{localError || error}</span>
        </div>
      )}

      {/* Formulario */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5">
            Usuario o Correo
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
              <User className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={identifier}
              onChange={e => setIdentifier(e.target.value)}
              placeholder="Ej: Admin o tu_correo@dominio.cl"
              className="w-full pl-10 pr-4 py-2.5 bg-republicano-light border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy focus:bg-white transition-all text-slate-800"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5">
            Contraseña
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
              <Lock className="w-4 h-4" />
            </span>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full pl-10 pr-4 py-2.5 bg-republicano-light border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy focus:bg-white transition-all text-slate-800"
              required
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-republicano-primary w-full py-3.5 px-4 font-bold font-condensed uppercase tracking-wider text-base rounded-full shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 group disabled:opacity-50 cursor-pointer"
          style={{ backgroundColor: '#2b456d', color: '#ffffff' }}
        >
          {loading ? (
            <span className="text-white">Ingresando...</span>
          ) : (
            <>
              <span className="text-white">Iniciar Sesión</span>
              <ArrowRight className="w-4 h-4 text-white group-hover:translate-x-1 transition-transform" />
            </>
          )}
        </button>
      </form>

      {/* Sugerencias de Cuentas Semilla */}
      <div className="mt-7 pt-5 border-t border-slate-100">
        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-condensed text-center mb-2.5">
          Accesos Rápidos de Demostración
        </p>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => handleQuickFill('Admin', 'nuevo123')}
            className="btn-republicano-secondary px-2 py-2 text-xs rounded-xl transition-colors flex flex-col items-center cursor-pointer disabled:opacity-50"
          >
            <span className="font-bold font-condensed uppercase text-xs">Admin</span>
            <span className="text-[10px] opacity-75">nuevo123</span>
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => handleQuickFill('Reclutador', 'nuevo123')}
            className="btn-republicano-secondary px-2 py-2 text-xs rounded-xl transition-colors flex flex-col items-center cursor-pointer disabled:opacity-50"
          >
            <span className="font-bold font-condensed uppercase text-xs">Reclutador</span>
            <span className="text-[10px] opacity-75">nuevo123</span>
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => handleQuickFill('Candidato', 'nuevo123')}
            className="btn-republicano-secondary px-2 py-2 text-xs rounded-xl transition-colors flex flex-col items-center cursor-pointer disabled:opacity-50"
          >
            <span className="font-bold font-condensed uppercase text-xs">Candidato</span>
            <span className="text-[10px] opacity-75">nuevo123</span>
          </button>
        </div>
      </div>
    </div>
  );
};
