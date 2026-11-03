import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Lock, CreditCard, AlertCircle, ArrowRight } from 'lucide-react';
import { formatRunInput } from '../../utils/runValidator';

interface LoginFormProps {
  onSuccess?: () => void;
  onSwitchToRegister?: () => void;
}

export const LoginForm: React.FC<LoginFormProps> = ({
  onSuccess,
}) => {
  const { login, error, clearError, loading } = useAuth();
  const [rut, setRut] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const handleRutChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setRut(formatRunInput(e.target.value));
    if (localError) setLocalError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearError();

    if (!rut.trim()) {
      setLocalError('Por favor ingrese su RUT');
      return;
    }
    if (!password) {
      setLocalError('Por favor ingrese su contraseña');
      return;
    }

    try {
      await login({
        rut: rut.trim(),
        password,
      });
      if (onSuccess) onSuccess();
    } catch {
      // Error manejado en contexto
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
            RUT
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
              <CreditCard className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={rut}
              onChange={handleRutChange}
              maxLength={10}
              placeholder="Ej: 12345678-9"
              className="w-full pl-10 pr-4 py-2.5 bg-republicano-light border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-republicano-navy focus:bg-white transition-all text-slate-800"
              required
            />
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Ingrese su RUT sin puntos y con guion (ej: 12345678-9)
          </p>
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
    </div>
  );
};
