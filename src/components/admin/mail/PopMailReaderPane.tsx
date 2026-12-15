import React, { useMemo, useState } from 'react';
import {
  MailOpen,
  Reply,
  Trash2,
  Paperclip,
  Download,
  FileText,
  Code,
  RefreshCw,
} from 'lucide-react';
import type { PopMailAttachmentMeta, PopMailDetail } from '../../../types/popMail.types';
import {
  formatBytes,
  formatMailDate,
  sanitizeEmailHtml,
  stripHtmlToPlainText,
} from '../../../utils/popMailUtils';
import { LoadingSpinner } from '../../common/LoadingSpinner';

interface PopMailReaderPaneProps {
  message: PopMailDetail | null;
  isLoading: boolean;
  isDeleting: boolean;
  downloadingAttachmentIndex: number | null;
  onReply: (message: PopMailDetail) => void;
  onRequestDelete: (message: PopMailDetail) => void;
  onDownloadAttachment: (message: PopMailDetail, attachment: PopMailAttachmentMeta) => void;
}

/**
 * Visor seguro de correos POP3.
 * Renderiza contenido HTML dentro de un iframe con sandbox estricto y sanitización previa.
 */
export const PopMailReaderPane: React.FC<PopMailReaderPaneProps> = ({
  message,
  isLoading,
  isDeleting,
  downloadingAttachmentIndex,
  onReply,
  onRequestDelete,
  onDownloadAttachment,
}) => {
  const [preferPlainText, setPreferPlainText] = useState(false);

  const hasHtml = Boolean(message?.htmlBody && message.htmlBody.trim().length > 0);
  const hasText = Boolean(message?.textBody && message.textBody.trim().length > 0);

  const sanitizedHtml = useMemo(() => {
    if (!message?.htmlBody) return '';
    return sanitizeEmailHtml(message.htmlBody);
  }, [message?.htmlBody]);

  const fallbackPlainText = useMemo(() => {
    if (!message) return '';
    if (message.textBody && message.textBody.trim()) return message.textBody;
    return stripHtmlToPlainText(message.htmlBody);
  }, [message]);

  if (isLoading) {
    return (
      <div className="bg-white border border-republicano-border rounded-2xl shadow-sm min-h-[540px] flex items-center justify-center p-8">
        <LoadingSpinner message="Descargando contenido del correo desde el servidor POP3..." />
      </div>
    );
  }

  if (!message) {
    return (
      <div className="bg-white border border-republicano-border rounded-2xl shadow-sm min-h-[540px] flex flex-col items-center justify-center text-center p-10">
        <div className="w-16 h-16 rounded-2xl bg-republicano-light border border-republicano-border flex items-center justify-center mb-4">
          <MailOpen className="w-8 h-8 text-republicano-blue" />
        </div>
        <h3 className="text-lg font-black font-display text-republicano-navy">
          Seleccione un correo para leerlo
        </h3>
        <p className="text-xs text-republicano-gray max-w-sm mt-1 leading-relaxed">
          Haz clic en cualquier mensaje de la bandeja izquierda para visualizar su contenido completo, descargar adjuntos, responder o eliminarlo del servidor POP3.
        </p>
      </div>
    );
  }

  const showHtmlMode = hasHtml && !preferPlainText;

  return (
    <div className="bg-white border border-republicano-border rounded-2xl shadow-sm flex flex-col overflow-hidden min-h-[540px] max-h-[760px]">
      {/* Encabezado del mensaje */}
      <div className="p-5 border-b border-slate-200 bg-republicano-card space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h3 className="text-base sm:text-lg font-black font-display text-republicano-navy leading-snug break-words flex-1 min-w-0">
            {message.subject}
          </h3>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {hasHtml && hasText && (
              <button
                type="button"
                onClick={() => setPreferPlainText(prev => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold font-condensed uppercase tracking-wider bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
                title={showHtmlMode ? 'Cambiar a vista de texto plano' : 'Cambiar a vista HTML'}
              >
                {showHtmlMode ? (
                  <>
                    <FileText className="w-3.5 h-3.5" />
                    <span>Texto</span>
                  </>
                ) : (
                  <>
                    <Code className="w-3.5 h-3.5" />
                    <span>HTML</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => onReply(message)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold font-condensed uppercase tracking-wider bg-republicano-navy hover:bg-republicano-blue text-white shadow-xs transition-colors cursor-pointer"
            >
              <Reply className="w-3.5 h-3.5" />
              <span>Responder</span>
            </button>

            <button
              type="button"
              onClick={() => onRequestDelete(message)}
              disabled={isDeleting}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold font-condensed uppercase tracking-wider bg-republicano-red hover:bg-republicano-crimson text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Eliminar</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-600 bg-white border border-slate-200/80 rounded-xl p-3">
          <div className="truncate" title={message.from}>
            <span className="font-bold text-slate-500">De:</span>{' '}
            <span className="font-semibold text-slate-900">{message.from}</span>
          </div>
          <div className="sm:text-right text-slate-500">
            <span className="font-bold">Fecha:</span>{' '}
            <span>{formatMailDate(message.dateIso, message.dateRaw)}</span>
          </div>
          {message.to && (
            <div className="truncate" title={message.to}>
              <span className="font-bold text-slate-500">Para:</span>{' '}
              <span className="text-slate-700">{message.to}</span>
            </div>
          )}
          <div className="sm:text-right text-slate-400 font-mono text-[11px]">
            Tamaño: {formatBytes(message.sizeBytes)}
          </div>
          {message.cc && (
            <div className="sm:col-span-2 truncate" title={message.cc}>
              <span className="font-bold text-slate-500">CC:</span>{' '}
              <span className="text-slate-700">{message.cc}</span>
            </div>
          )}
        </div>

        {/* Barra de adjuntos */}
        {message.attachments.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold font-condensed uppercase tracking-wider text-slate-500">
              <Paperclip className="w-3.5 h-3.5 text-republicano-blue" />
              Adjuntos ({message.attachments.length}):
            </span>
            {message.attachments.map(att => {
              const isDownloading = downloadingAttachmentIndex === att.index;
              return (
                <button
                  key={`${message.uidl}-${att.index}`}
                  type="button"
                  onClick={() => onDownloadAttachment(message, att)}
                  disabled={isDownloading}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 border border-slate-200 hover:border-republicano-cyan text-xs text-slate-700 transition-colors cursor-pointer disabled:opacity-50 max-w-[240px]"
                  title={`Descargar ${att.filename} (${formatBytes(att.sizeBytes)})`}
                >
                  {isDownloading ? (
                    <RefreshCw className="w-3.5 h-3.5 text-republicano-cyan animate-spin shrink-0" />
                  ) : (
                    <Download className="w-3.5 h-3.5 text-republicano-cyan shrink-0" />
                  )}
                  <span className="truncate font-medium">{att.filename}</span>
                  <span className="text-[10px] text-slate-400 font-mono shrink-0">
                    {formatBytes(att.sizeBytes)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Cuerpo del mensaje */}
      <div className="flex-1 overflow-y-auto bg-white">
        {showHtmlMode ? (
          <iframe
            title={`Contenido del correo ${message.subject}`}
            sandbox=""
            srcDoc={sanitizedHtml}
            className="w-full h-full min-h-[380px] border-0 bg-white"
          />
        ) : (
          <div className="p-5">
            {fallbackPlainText ? (
              <pre className="whitespace-pre-wrap break-words font-sans text-sm text-slate-800 leading-relaxed">
                {fallbackPlainText}
              </pre>
            ) : (
              <p className="text-xs italic text-slate-400">
                Este correo no contiene cuerpo de texto visible.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
