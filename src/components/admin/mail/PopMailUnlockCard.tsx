import React, { useState } from 'react';
import { Lock, Eye, EyeOff, ArrowLeft, ShieldCheck, RefreshCw } from 'lucide-react';
import { POP_MAIL_ADMIN_RUT_DISPLAY } from '../../../utils/userSecurity';
import { Alert } from '../../common/Alert';

interface PopMailUnlockCardProps {
  isSubmitting: boolean;
  errorMessage: string | null;
  onUnlock: (password: string) => Promise<void>;
  onBack: () => void;
  onClearError: () => void;
}

/**
 * Tarjeta de verificación de identidad en servidor para activar la cookie HttpOnly
 * del buzón POP3/SMTP del administrador 13961491-7.
 */
export const PopMailUnlockCard: React.FC<PopMailUnlockCardProps> = ({
  isSubmitting,
  errorMessage,
  onUnlock,
  onBack,
  onClearError,
}) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim() || isSubmitting) return;
    await onUnlock(password);
  };

  return (
    <div className="max-w-lg mx-auto bg-white border border-republicano-border rounded-3xl shadow-sm overflow-hidden">
      <div className="bg-gradient-to-r from-republicano-navy via-republicano-blue to-republicano-dark p-6 text-white border-b-4 border-republicano-red">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-white/15 border border-white/25 text-[11px] font-bold font-condensed uppercase tracking-wider mb-3">
          <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
          <span>Verificación de Seguridad • Exclusivo {POP_MAIL_ADMIN_RUT_DISPLAY}</span>
        </div>
        <h2 className="text-xl font-black font-display tracking-tight">
          Desbloquear Buzón POP3 / SMTP
        </h2>
        <p className="text-xs text-blue-100/90 mt-1">
          Confirma tu contraseña de ingreso a la plataforma para iniciar una sesión segura en el servidor de correo.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        {errorMessage && (
          <Alert type="error" message={errorMessage} onClose={onClearError} />
        )}

        <div>
          <label className="block text-xs font-bold font-condensed uppercase tracking-wider text-slate-600 mb-1.5">
            RUT Autorizado
          </label>
          <input
            type="text"
            value={POP_MAIL_ADMIN_RUT_DISPLAY}
            readOnly
            className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm font-mono font-bold text-slate-700 cursor-not-allowed"
          />
        </div>

        <div>
          <label
            htmlFor="pop-mail-unlock-password"
            className="block text-xs font-bold font-condensed uppercase tracking-wider text-slate-600 mb-1.5"
          >
            Contraseña de Plataforma *
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 pointer-events-none">
              <Lock className="w-4 h-4" />
            </span>
            <input
              id="pop-mail-unlock-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Ingrese su contraseña de acceso"
              autoFocus
              disabled={isSubmitting}
              className="w-full pl-10 pr-10 py-2.5 bg-republicano-light border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-republicano-navy focus:bg-white transition-all"
            />
            <button
              type="button"
              onClick={() => setShowPassword(prev => !prev)}
              className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 cursor-pointer"
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={onBack}
            disabled={isSubmitting}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold font-condensed uppercase tracking-wider text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver</span>
          </button>

          <button
            type="submit"
            disabled={isSubmitting || !password.trim()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold font-condensed uppercase tracking-wider bg-republicano-navy hover:bg-republicano-blue text-white shadow-sm transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Verificando...</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                <span>Acceder al Buzón</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
