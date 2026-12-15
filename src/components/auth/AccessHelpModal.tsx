import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  HelpCircle,
  KeyRound,
  MailWarning,
  Clock,
  AlertCircle,
  Info,
  Mail,
  ShieldCheck,
} from 'lucide-react';

interface AccessHelpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenRecovery?: () => void;
}

interface HelpQuestionItem {
  id: string;
  question: string;
  answer: React.ReactNode;
  icon: React.ReactNode;
}

/**
 * Pantalla emergente centrada con velo oscuro que entrega la guía oficial
 * de "Ayuda de acceso" y contacto de soporte para la plataforma Talento.
 */
export const AccessHelpModal: React.FC<AccessHelpModalProps> = ({
  isOpen,
  onClose,
  onOpenRecovery,
}) => {
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const faqItems: readonly HelpQuestionItem[] = [
    {
      id: 'first-time',
      icon: <KeyRound className="w-4 h-4 text-republicano-blue shrink-0 mt-0.5" />,
      question: '¿Cómo obtengo mi clave por primera vez?',
      answer: (
        <>
          Selecciona <strong>&quot;Obtener o recuperar contraseña&quot;</strong>, ingresa tu RUT
          sin puntos y con guion, y solicita el enlace que te permitirá definir tu contraseña.
        </>
      ),
    },
    {
      id: 'no-email',
      icon: <MailWarning className="w-4 h-4 text-republicano-blue shrink-0 mt-0.5" />,
      question: '¿Qué hago si no recibo el correo?',
      answer: (
        <>
          Revisa tu bandeja de entrada y la carpeta de correo no deseado (<strong>Spam</strong>).
          Si encuentras el mensaje de <strong>Talento Republicano</strong>, márcalo como correo
          deseado o <strong>&quot;No es Spam&quot;</strong>. Si no lo recibiste, contacta a
          nuestro equipo de soporte.
        </>
      ),
    },
    {
      id: 'expired-link',
      icon: <Clock className="w-4 h-4 text-republicano-blue shrink-0 mt-0.5" />,
      question: '¿Qué hago si el enlace ha vencido?',
      answer: (
        <>
          El enlace es personal, de <strong>un solo uso</strong> y tiene una vigencia de{' '}
          <strong>30 minutos</strong>. Si ha vencido, solicita uno nuevo desde{' '}
          <strong>Obtener o recuperar contraseña</strong>.
        </>
      ),
    },
    {
      id: 'cant-login',
      icon: <AlertCircle className="w-4 h-4 text-republicano-blue shrink-0 mt-0.5" />,
      question: '¿Qué hago si no puedo iniciar sesión?',
      answer: (
        <>
          Verifica que hayas ingresado correctamente tu RUT y contraseña. Si el problema persiste,
          contacta a nuestro equipo de soporte.
        </>
      ),
    },
  ];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="access-help-modal-title"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-lg max-h-[90vh] flex flex-col bg-white rounded-3xl shadow-2xl border border-republicano-border overflow-hidden">
        {/* Encabezado institucional */}
        <div className="bg-gradient-to-r from-republicano-navy via-republicano-blue to-republicano-dark px-6 py-5 text-white border-b-4 border-republicano-red shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                <HelpCircle className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <h2
                  id="access-help-modal-title"
                  className="text-lg font-black font-display tracking-tight leading-tight"
                >
                  Ayuda de acceso
                </h2>
                <p className="text-xs text-blue-100 mt-0.5">
                  ¿Necesitas ayuda para ingresar a Talento?
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              aria-label="Cerrar ayuda de acceso"
              title="Cerrar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Contenido desplazable */}
        <div className="p-6 space-y-4 overflow-y-auto text-xs text-slate-700 leading-relaxed">
          {/* Preguntas frecuentes */}
          <div className="space-y-3">
            {faqItems.map(item => (
              <div
                key={item.id}
                className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1"
              >
                <div className="flex items-start gap-2">
                  {item.icon}
                  <h3 className="font-bold text-republicano-navy text-xs sm:text-[13px]">
                    {item.question}
                  </h3>
                </div>
                <p className="pl-6 text-slate-600">{item.answer}</p>
              </div>
            ))}
          </div>

          {/* Nota institucional */}
          <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-950 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
            <p className="font-medium">
              <strong>Nota:</strong> Recuerda que el acceso es exclusivo para militantes
              Republicanos acreditados.
            </p>
          </div>

          {/* Soporte de acceso */}
          <div className="p-4 rounded-2xl bg-republicano-light/80 border border-republicano-border space-y-2">
            <div className="flex items-center gap-2 text-republicano-navy font-black font-display text-sm">
              <Mail className="w-4 h-4 text-republicano-red shrink-0" />
              <h3>Soporte de acceso</h3>
            </div>
            <p className="text-slate-700">
              Si no logras resolver tu problema, escríbenos a:{' '}
              <a
                href="mailto:talento@republicanosaraucania.cl"
                className="font-bold text-republicano-navy underline hover:text-republicano-red transition-colors break-all"
              >
                talento@republicanosaraucania.cl
              </a>
            </p>
            <div className="space-y-1">
              <p className="font-semibold text-republicano-navy">Indícanos:</p>
              <ul className="list-disc pl-5 space-y-0.5 text-slate-700">
                <li>Teléfono celular de contacto.</li>
                <li>Breve descripción del problema.</li>
              </ul>
            </div>
            <p className="text-slate-600 pt-0.5">
              Nuestro equipo se comunicará contigo para brindarte asistencia.
            </p>
          </div>

          {/* Aviso destacado de seguridad */}
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 flex items-center gap-2.5 font-bold">
            <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0" />
            <span>Por seguridad, no compartas tu contraseña.</span>
          </div>
        </div>

        {/* Pie del modal */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 shrink-0">
          {onOpenRecovery && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenRecovery();
              }}
              className="btn-republicano-secondary px-4 py-2.5 rounded-xl font-bold font-condensed uppercase tracking-wider text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Obtener o Recuperar Mi Clave</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="btn-republicano-primary px-6 py-2.5 rounded-xl font-bold font-condensed uppercase tracking-wider text-xs shadow-sm cursor-pointer"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
