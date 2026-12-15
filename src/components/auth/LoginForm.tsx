import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Lock, CreditCard, AlertCircle, ArrowRight, Eye, EyeOff, KeyRound, HelpCircle } from 'lucide-react';
import { formatRunInput } from '../../utils/runValidator';
import { PasswordRecoveryModal } from './PasswordRecoveryModal';
import { AccessHelpModal } from './AccessHelpModal';

interface LoginFormProps {
  onSuccess?: () => void;
  onSwitchToRegister?: () => void;
  onOpenRecovery?: (initialRut: string) => void;
}

export const LoginForm: React.FC<LoginFormProps> = ({
  onSuccess,
  onOpenRecovery,
}) => {
  const { login, error, clearError, loading } = useAuth();
  const [rut, setRut] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [isRecoveryOpen, setIsRecoveryOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);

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
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full pl-10 pr-10 py-2.5 bg-republicano-light border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy focus:bg-white transition-all text-slate-800"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(prev => !prev)}
              tabIndex={-1}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
              aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
              title={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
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

        {/* Botones de Recuperación y Ayuda de Acceso debajo de Iniciar Sesión */}
        <div className="pt-2 space-y-2.5 text-center">
          <button
            type="button"
            onClick={() => {
              if (onOpenRecovery) {
                onOpenRecovery(rut);
              } else {
                setIsRecoveryOpen(true);
              }
            }}
            className="w-full py-2.5 px-4 rounded-xl border border-republicano-border bg-republicano-light/70 hover:bg-republicano-light text-republicano-navy hover:text-republicano-red font-bold font-condensed uppercase tracking-wider text-xs transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <KeyRound className="w-4 h-4 text-republicano-red" />
            <span>Obtener o Recuperar Mi Clave</span>
          </button>

          <button
            type="button"
            onClick={() => setIsHelpOpen(true)}
            className="w-full py-2 px-4 rounded-xl border border-sky-200 bg-sky-50/70 hover:bg-sky-100/80 text-republicano-blue hover:text-republicano-navy font-bold font-condensed uppercase tracking-wider text-xs transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-sky-600" />
            <span>Ayuda de Acceso</span>
          </button>
        </div>
      </form>

      {!onOpenRecovery && (
        <PasswordRecoveryModal
          isOpen={isRecoveryOpen}
          initialRut={rut}
          onClose={() => setIsRecoveryOpen(false)}
        />
      )}

      <AccessHelpModal
        isOpen={isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
        onOpenRecovery={() => {
          if (onOpenRecovery) {
            onOpenRecovery(rut);
          } else {
            setIsRecoveryOpen(true);
          }
        }}
      />
    </div>
  );
};
