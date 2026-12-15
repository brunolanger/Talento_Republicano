import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  RefreshCw,
  Check,
  KeyRound,
} from 'lucide-react';
import { PasswordRecoveryService } from '../../services/passwordRecoveryService';
import {
  evaluateRecoveryPasswordStrength,
  getInvalidTokenReasonMessage,
} from '../../utils/passwordRecovery';

interface ResetPasswordModalProps {
  token: string | null;
  onClose: () => void;
  onRequestNewRecovery?: () => void;
}

/**
 * Frame emergente centrado con velo oscuro para completar el restablecimiento
 * de contraseña cuando el usuario abre el enlace seguro recibido por correo.
 */
export const ResetPasswordModal: React.FC<ResetPasswordModalProps> = ({
  token,
  onClose,
  onRequestNewRecovery,
}) => {
  const [phase, setPhase] = useState<'validating' | 'invalid' | 'form' | 'completed'>('validating');
  const [rutMasked, setRutMasked] = useState<string | null>(null);
  const [invalidMessage, setInvalidMessage] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [completedMessage, setCompletedMessage] = useState<string>('');

  const strength = useMemo(
    () => evaluateRecoveryPasswordStrength(newPassword, confirmPassword),
    [newPassword, confirmPassword]
  );

  useEffect(() => {
    if (!token) return;
    let mounted = true;

    async function verify() {
      setPhase('validating');
      setSubmitError(null);
      try {
        const res = await PasswordRecoveryService.validateResetToken(token!);
        if (!mounted) return;
        if (res.isValid) {
          setRutMasked(res.rutMasked || null);
          setPhase('form');
        } else {
          setInvalidMessage(getInvalidTokenReasonMessage(res.reason));
          setPhase('invalid');
        }
      } catch {
        if (!mounted) return;
        setInvalidMessage(getInvalidTokenReasonMessage('invalid'));
        setPhase('invalid');
      }
    }

    verify();
    return () => {
      mounted = false;
    };
  }, [token]);

  useEffect(() => {
    if (!token) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [token]);

  if (!token) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!strength.isValid) {
      setSubmitError(strength.errorMessage || 'Revise los requisitos de la nueva contraseña.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await PasswordRecoveryService.completePasswordReset(token, newPassword.trim());
      setCompletedMessage(res.message);
      setPhase('completed');
    } catch (err: any) {
      setSubmitError(err?.message || 'No fue posible actualizar la contraseña.');
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-password-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-republicano-border overflow-hidden">
        {/* Encabezado */}
        <div className="bg-gradient-to-r from-republicano-navy via-republicano-blue to-republicano-dark px-6 py-5 text-white border-b-4 border-republicano-red">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <h2
                  id="reset-password-modal-title"
                  className="text-lg font-black font-display tracking-tight leading-tight"
                >
                  Restablecer Contraseña
                </h2>
                <p className="text-[11px] text-blue-100 mt-0.5">
                  {rutMasked ? `Cuenta RUT ${rutMasked}` : 'Enlace seguro de un solo uso'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/15 transition-colors cursor-pointer disabled:opacity-40"
              aria-label="Cerrar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-7">
          {phase === 'validating' && (
            <div className="py-8 text-center space-y-3">
              <RefreshCw className="w-8 h-8 text-republicano-blue animate-spin mx-auto" />
              <p className="text-sm font-bold text-republicano-navy">
                Verificando enlace de seguridad...
              </p>
              <p className="text-xs text-slate-500">
                Validando autenticidad y vigencia del token de recuperación.
              </p>
            </div>
          )}

          {phase === 'invalid' && (
            <div className="space-y-5 text-center">
              <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 mx-auto flex items-center justify-center">
                <AlertCircle className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h3 className="text-base font-black font-display text-republicano-navy">
                  Enlace No Válido o Expirado
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">{invalidMessage}</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-republicano-secondary sm:w-1/2 py-2.5 px-4 rounded-xl font-bold font-condensed uppercase tracking-wider text-xs cursor-pointer"
                >
                  Cerrar
                </button>
                {onRequestNewRecovery && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onRequestNewRecovery();
                    }}
                    className="btn-republicano-primary sm:w-1/2 py-2.5 px-4 rounded-xl font-bold font-condensed uppercase tracking-wider text-xs cursor-pointer"
                  >
                    Solicitar Nuevo Enlace
                  </button>
                )}
              </div>
            </div>
          )}

          {phase === 'completed' && (
            <div className="space-y-5 text-center">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h3 className="text-base font-black font-display text-republicano-navy">
                  Contraseña Actualizada
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">{completedMessage}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="btn-republicano-primary w-full py-3 px-4 rounded-xl font-bold font-condensed uppercase tracking-wider text-xs shadow-sm cursor-pointer"
              >
                Ir a Iniciar Sesión
              </button>
            </div>
          )}

          {phase === 'form' && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {submitError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-xs text-rose-700">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span>{submitError}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="reset-new-password"
                  className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5"
                >
                  Nueva Contraseña <span className="text-republicano-red">*</span>
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    id="reset-new-password"
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="Ingrese su nueva contraseña"
                    className="w-full pl-10 pr-10 py-2.5 bg-republicano-light border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy focus:bg-white text-slate-900"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(prev => !prev)}
                    tabIndex={-1}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="reset-confirm-password"
                  className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5"
                >
                  Confirmar Nueva Contraseña <span className="text-republicano-red">*</span>
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    id="reset-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="Repita su nueva contraseña"
                    className="w-full pl-10 pr-10 py-2.5 bg-republicano-light border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy focus:bg-white text-slate-900"
                    required
                  />
                </div>
              </div>

              {/* Checklist de seguridad */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold font-condensed uppercase tracking-wider text-republicano-navy mb-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-republicano-blue" />
                  <span>Requisitos de Seguridad</span>
                </div>
                {strength.rules.map(rule => (
                  <div
                    key={rule.id}
                    className={`flex items-center gap-2 text-[11px] ${
                      rule.passed ? 'text-emerald-700 font-semibold' : 'text-slate-500'
                    }`}
                  >
                    <Check
                      className={`w-3.5 h-3.5 shrink-0 ${
                        rule.passed ? 'text-emerald-600' : 'text-slate-300'
                      }`}
                    />
                    <span>{rule.label}</span>
                  </div>
                ))}
              </div>

              <button
                type="submit"
                disabled={submitting || !strength.isValid}
                className="btn-republicano-primary w-full py-3 px-4 rounded-xl font-bold font-condensed uppercase tracking-wider text-xs shadow-sm hover:shadow-md transition-all inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Guardando Nueva Contraseña...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>Guardar Nueva Contraseña</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
