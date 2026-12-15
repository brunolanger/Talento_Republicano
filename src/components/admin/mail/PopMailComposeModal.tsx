import React, { useEffect, useState } from 'react';
import { Send, RefreshCw, Plus } from 'lucide-react';
import { Modal } from '../../common/Modal';
import { Alert } from '../../common/Alert';
import type { SendPopMailPayload } from '../../../types/popMail.types';
import { validateComposeMailInput } from '../../../utils/popMailUtils';

export interface PopMailComposeInitialValues {
  readonly to: string;
  readonly cc?: string;
  readonly subject: string;
  readonly bodyText: string;
  readonly inReplyTo?: string;
}

interface PopMailComposeModalProps {
  isOpen: boolean;
  fromEmail: string;
  initialValues?: PopMailComposeInitialValues | null;
  isSending: boolean;
  onClose: () => void;
  onSend: (payload: SendPopMailPayload) => Promise<void>;
}

/**
 * Modal de redacción y respuesta de correos salientes por SMTP (STARTTLS puerto 587).
 */
export const PopMailComposeModal: React.FC<PopMailComposeModalProps> = ({
  isOpen,
  fromEmail,
  initialValues,
  isSending,
  onClose,
  onSend,
}) => {
  const [to, setTo] = useState('');
  const [cc, setCc] = useState('');
  const [bcc, setBcc] = useState('');
  const [showCopyFields, setShowCopyFields] = useState(false);
  const [subject, setSubject] = useState('');
  const [bodyText, setBodyText] = useState('');
  const [inReplyTo, setInReplyTo] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setTo(initialValues?.to || '');
    setCc(initialValues?.cc || '');
    setBcc('');
    setShowCopyFields(Boolean(initialValues?.cc));
    setSubject(initialValues?.subject || '');
    setBodyText(initialValues?.bodyText || '');
    setInReplyTo(initialValues?.inReplyTo || '');
    setValidationError(null);
  }, [isOpen, initialValues]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSending) return;

    const check = validateComposeMailInput({ to, cc, bcc, subject, bodyText });
    if (!check.isValid) {
      setValidationError(check.errors[0]);
      return;
    }

    setValidationError(null);
    try {
      await onSend({
        to,
        cc: cc.trim() || undefined,
        bcc: bcc.trim() || undefined,
        subject: subject.trim(),
        bodyText,
        inReplyTo: inReplyTo || undefined,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'No fue posible enviar el correo.';
      setValidationError(msg);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!isSending) onClose();
      }}
      title={inReplyTo ? 'Responder Correo Institucional' : 'Redactar Nuevo Correo'}
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {validationError && (
          <Alert
            type="error"
            message={validationError}
            onClose={() => setValidationError(null)}
          />
        )}

        <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-republicano-light border border-republicano-border text-xs">
          <div className="truncate">
            <span className="font-bold text-slate-500">De:</span>{' '}
            <span className="font-bold text-republicano-navy">
              Talento Republicano &lt;{fromEmail}&gt;
            </span>
          </div>
          {!showCopyFields && (
            <button
              type="button"
              onClick={() => setShowCopyFields(true)}
              className="inline-flex items-center gap-1 text-[11px] font-bold font-condensed uppercase tracking-wider text-republicano-cyan hover:text-republicano-navy cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>CC / CCO</span>
            </button>
          )}
        </div>

        <div>
          <label
            htmlFor="pop-mail-to"
            className="block text-xs font-bold font-condensed uppercase tracking-wider text-slate-600 mb-1"
          >
            Para * <span className="normal-case font-normal text-slate-400">(separados por coma)</span>
          </label>
          <input
            id="pop-mail-to"
            type="text"
            value={to}
            onChange={e => setTo(e.target.value)}
            placeholder="destinatario@dominio.cl"
            disabled={isSending}
            className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-republicano-navy transition-all"
          />
        </div>

        {showCopyFields && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="pop-mail-cc"
                className="block text-xs font-bold font-condensed uppercase tracking-wider text-slate-600 mb-1"
              >
                CC
              </label>
              <input
                id="pop-mail-cc"
                type="text"
                value={cc}
                onChange={e => setCc(e.target.value)}
                placeholder="copia@dominio.cl"
                disabled={isSending}
                className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-republicano-navy transition-all"
              />
            </div>

            <div>
              <label
                htmlFor="pop-mail-bcc"
                className="block text-xs font-bold font-condensed uppercase tracking-wider text-slate-600 mb-1"
              >
                CCO (Copia oculta)
              </label>
              <input
                id="pop-mail-bcc"
                type="text"
                value={bcc}
                onChange={e => setBcc(e.target.value)}
                placeholder="oculta@dominio.cl"
                disabled={isSending}
                className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-republicano-navy transition-all"
              />
            </div>
          </div>
        )}

        <div>
          <label
            htmlFor="pop-mail-subject"
            className="block text-xs font-bold font-condensed uppercase tracking-wider text-slate-600 mb-1"
          >
            Asunto *
          </label>
          <input
            id="pop-mail-subject"
            type="text"
            value={subject}
            onChange={e => setSubject(e.target.value)}
            placeholder="Asunto del mensaje"
            disabled={isSending}
            className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-republicano-navy transition-all"
          />
        </div>

        <div>
          <label
            htmlFor="pop-mail-body"
            className="block text-xs font-bold font-condensed uppercase tracking-wider text-slate-600 mb-1"
          >
            Mensaje *
          </label>
          <textarea
            id="pop-mail-body"
            rows={10}
            value={bodyText}
            onChange={e => setBodyText(e.target.value)}
            placeholder="Escribe tu mensaje aquí..."
            disabled={isSending}
            className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-republicano-navy transition-all resize-y"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            disabled={isSending}
            className="px-4 py-2.5 text-xs font-bold font-condensed uppercase tracking-wider text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            Cancelar
          </button>

          <button
            type="submit"
            disabled={isSending}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold font-condensed uppercase tracking-wider rounded-xl bg-republicano-navy hover:bg-republicano-blue text-white shadow-sm transition-all cursor-pointer disabled:opacity-50"
          >
            {isSending ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Enviando vía SMTP...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Enviar Correo</span>
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};
