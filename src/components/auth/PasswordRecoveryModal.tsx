import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  KeyRound,
  CreditCard,
  Send,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Info,
  Mail,
} from 'lucide-react';
import { formatRunInput, validateRun } from '../../utils/runValidator';
import { PasswordRecoveryService } from '../../services/passwordRecoveryService';

interface PasswordRecoveryModalProps {
  isOpen: boolean;
  initialRut?: string;
  onClose: () => void;
}

/**
 * Frame emergente centrado con velo oscuro que inmoviliza el resto de la web.
 * Solicita únicamente el RUT para despachar un enlace seguro de restablecimiento
 * al correo electrónico asociado a la cuenta.
 */
export const PasswordRecoveryModal: React.FC<PasswordRecoveryModalProps> = ({
  isOpen,
  initialRut = '',
  onClose,
}) => {
  const [rut, setRut] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setRut(initialRut ? formatRunInput(initialRut) : '');
    setErrorMessage(null);
    setSuccessMessage(null);
    setSubmitting(false);
  }, [isOpen, initialRut]);

  // Inmovilizar el desplazamiento de la página de fondo y permitir cierre con Escape
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const handleRutChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setRut(formatRunInput(e.target.value));
    if (errorMessage) setErrorMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const validation = validateRun(rut);
    if (!validation.isValid) {
      setErrorMessage(
        validation.error || 'Ingrese un RUT válido sin puntos y con guion (ej: 12345678-9).'
      );
      return;
    }

    try {
      setSubmitting(true);
      const result = await PasswordRecoveryService.requestRecoveryByRut(validation.cleanRun);
      setSuccessMessage(result.message);
    } catch (err: any) {
      setErrorMessage(
        err?.message || 'No fue posible enviar la solicitud de recuperación. Intente nuevamente.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const spamNoticeBox = (
    <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-300 text-sky-950 text-xs leading-relaxed space-y-2.5 text-left shadow-2xs">
      <div className="flex items-start gap-2.5">
        <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
        <span className="font-medium">
          Revise su carpeta de <strong>Spam</strong>, es posible que el correo de verificación{' '}
          <strong>&quot;Talento Republicano&quot;</strong> haya sido marcado como Spam, por favor
          indique que <strong>no es spam</strong>, así nos ayuda a mejorar nuestro servicio.
        </span>
      </div>

      <div className="flex items-start gap-2.5 pt-2.5 border-t border-sky-200/80">
        <Mail className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
        <span className="font-medium">
          Si no has recibido ningún mail de nuestra plataforma, es posible que no tengamos sus datos
          de enrolamiento o falte vuestro correo, para ello favor escribirnos a{' '}
          <a
            href="mailto:talento@republicanosaraucania.cl"
            className="font-bold text-republicano-navy underline hover:text-republicano-red transition-colors"
          >
            talento@republicanosaraucania.cl
          </a>{' '}
          indicando tu RUN y teléfono de contacto. Te ayudaremos a gestionar tu acceso.
        </span>
      </div>
    </div>
  );

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="password-recovery-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-republicano-border overflow-hidden">
        {/* Encabezado institucional en gradiente */}
        <div className="relative bg-gradient-to-r from-republicano-navy via-republicano-blue to-republicano-dark px-6 py-5 text-white border-b-4 border-republicano-red">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <h2
                  id="password-recovery-modal-title"
                  className="text-lg font-black font-display tracking-tight leading-tight"
                >
                  Recuperar Mi Clave
                </h2>
                <p className="text-[11px] text-blue-100 mt-0.5">
                  Envío de enlace seguro de restablecimiento
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/15 transition-colors cursor-pointer disabled:opacity-40"
              aria-label="Cerrar ventana"
              title="Cerrar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Contenido central del frame */}
        <div className="p-6 sm:p-7">
          {successMessage ? (
            <div className="space-y-5 text-center">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div className="space-y-2">
                <h3 className="text-base font-black font-display text-republicano-navy">
                  Solicitud Procesada
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">{successMessage}</p>
              </div>

              <div className="p-3 rounded-xl bg-republicano-light border border-slate-200 text-[11px] text-republicano-gray flex items-start gap-2 text-left">
                <ShieldCheck className="w-4 h-4 text-republicano-blue shrink-0 mt-0.5" />
                <span>
                  El enlace enviado es personal, de <strong>un solo uso</strong> y caduca
                  automáticamente en <strong>30 minutos</strong>.
                </span>
              </div>

              {spamNoticeBox}

              <button
                type="button"
                onClick={onClose}
                className="btn-republicano-primary w-full py-3 px-4 rounded-xl font-bold font-condensed uppercase tracking-wider text-xs shadow-sm hover:shadow-md transition-all cursor-pointer"
              >
                Volver al Inicio de Sesión
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <p className="text-xs text-slate-600 leading-relaxed">
                Ingresa tu <strong>RUT</strong> y te enviaremos un enlace seguro al correo
                electrónico registrado en tu cuenta para definir una nueva contraseña.
              </p>

              {errorMessage && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-700">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span className="flex-1">{errorMessage}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="recovery-rut-input"
                  className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5"
                >
                  RUT Asociado a tu Cuenta <span className="text-republicano-red">*</span>
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                    <CreditCard className="w-4 h-4" />
                  </span>
                  <input
                    id="recovery-rut-input"
                    type="text"
                    value={rut}
                    onChange={handleRutChange}
                    maxLength={10}
                    autoFocus
                    placeholder="Ej: 12345678-9"
                    className="w-full pl-10 pr-4 py-3 bg-republicano-light border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-republicano-navy focus:bg-white transition-all text-slate-800"
                    required
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Ingresa solo tu RUT sin puntos y con guion (ej: 12345678-9).
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-500 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-republicano-blue shrink-0 mt-0.5" />
                <span>
                  Por seguridad informática, nunca revelamos el correo asociado en pantalla ni
                  enviamos contraseñas en texto plano.
                </span>
              </div>

              {spamNoticeBox}

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="btn-republicano-secondary sm:w-1/3 py-2.5 px-4 rounded-xl font-bold font-condensed uppercase tracking-wider text-xs transition-all cursor-pointer disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-republicano-primary sm:flex-1 py-2.5 px-4 rounded-xl font-bold font-condensed uppercase tracking-wider text-xs shadow-sm hover:shadow-md transition-all inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Enviando Enlace...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Enviar Enlace de Recuperación</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
