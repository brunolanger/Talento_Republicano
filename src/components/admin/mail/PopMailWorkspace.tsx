import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Mail,
  PenSquare,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
  Server,
  Trash2,
} from 'lucide-react';
import type { UserProfile } from '../../../types/auth.types';
import type {
  PopMailAttachmentMeta,
  PopMailDetail,
  PopMailMailboxInfo,
  PopMailSummary,
  SendPopMailPayload,
} from '../../../types/popMail.types';
import { isPopMailAdmin, POP_MAIL_ADMIN_RUT_DISPLAY } from '../../../utils/userSecurity';
import {
  buildReplyQuote,
  buildReplySubject,
  extractEmailAddress,
  filterMailSummaries,
  formatBytes,
} from '../../../utils/popMailUtils';
import { PopMailAuthRequiredError, PopMailService } from '../../../services/popMailService';
import { Alert } from '../../common/Alert';
import { Modal } from '../../common/Modal';
import { PopMailUnlockCard } from './PopMailUnlockCard';
import { PopMailListPane } from './PopMailListPane';
import { PopMailReaderPane } from './PopMailReaderPane';
import {
  PopMailComposeInitialValues,
  PopMailComposeModal,
} from './PopMailComposeModal';

interface PopMailWorkspaceProps {
  currentAdminUser: UserProfile | null;
  onBack: () => void;
}

const DEFAULT_PAGE_SIZE = 50;

/**
 * Espacio de trabajo completo del Cliente de Correo POP3/SMTP.
 * Exclusivo para el administrador 13961491-7.
 */
export const PopMailWorkspace: React.FC<PopMailWorkspaceProps> = ({
  currentAdminUser,
  onBack,
}) => {
  const isAuthorized = isPopMailAdmin(currentAdminUser);

  const [requiresAuth, setRequiresAuth] = useState(false);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);

  const [mailbox, setMailbox] = useState<PopMailMailboxInfo | null>(null);
  const [messages, setMessages] = useState<readonly PopMailSummary[]>([]);
  const [totalMessages, setTotalMessages] = useState(0);
  const [totalBytes, setTotalBytes] = useState(0);
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');

  const [isLoadingList, setIsLoadingList] = useState(false);
  const [selectedUidl, setSelectedUidl] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<PopMailDetail | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [downloadingAttIdx, setDownloadingAttIdx] = useState<number | null>(null);

  const [checkedUidls, setCheckedUidls] = useState<Set<string>>(() => new Set());
  const [pendingDeleteUidls, setPendingDeleteUidls] = useState<readonly string[]>([]);
  const [pendingDeleteLabel, setPendingDeleteLabel] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [composeInitial, setComposeInitial] = useState<PopMailComposeInitialValues | null>(null);
  const [isSending, setIsSending] = useState(false);

  const [alertMessage, setAlertMessage] = useState<{
    type: 'success' | 'error' | 'warning' | 'info';
    title?: string;
    message: string;
  } | null>(null);

  const loadInbox = useCallback(
    async (targetPage = page) => {
      if (!isAuthorized) return;
      try {
        setIsLoadingList(true);
        const res = await PopMailService.listMessages(
          currentAdminUser,
          targetPage,
          DEFAULT_PAGE_SIZE
        );
        setRequiresAuth(false);
        setMailbox(res.mailbox);
        setMessages(res.messages);
        setTotalMessages(res.totalMessages);
        setTotalBytes(res.totalBytes);
        setPage(res.page);
        setCheckedUidls(new Set());
      } catch (err: unknown) {
        if (err instanceof PopMailAuthRequiredError) {
          setRequiresAuth(true);
          setUnlockError(null);
          return;
        }
        const msg = err instanceof Error ? err.message : 'No fue posible cargar la bandeja POP3.';
        setAlertMessage({
          type: 'error',
          title: 'Error de conexión POP3',
          message: msg,
        });
      } finally {
        setIsLoadingList(false);
      }
    },
    [currentAdminUser, isAuthorized, page]
  );

  useEffect(() => {
    if (isAuthorized) {
      loadInbox(1);
    }
  }, [isAuthorized]); // eslint-disable-line react-hooks/exhaustive-deps

  const filteredMessages = useMemo(
    () => filterMailSummaries(messages, searchTerm),
    [messages, searchTerm]
  );

  const handleUnlock = async (password: string) => {
    if (!currentAdminUser) return;
    try {
      setIsUnlocking(true);
      setUnlockError(null);
      const info = await PopMailService.authenticate(
        currentAdminUser.rut || POP_MAIL_ADMIN_RUT_DISPLAY,
        password
      );
      setMailbox(info);
      setRequiresAuth(false);
      await loadInbox(1);
    } catch (err: unknown) {
      setUnlockError(
        err instanceof Error ? err.message : 'No fue posible verificar tus credenciales.'
      );
    } finally {
      setIsUnlocking(false);
    }
  };

  const handleSelectMessage = async (summary: PopMailSummary) => {
    setSelectedUidl(summary.uidl);
    setSelectedDetail(null);
    try {
      setIsLoadingDetail(true);
      const detail = await PopMailService.readMessage(currentAdminUser, summary.uidl);
      setSelectedDetail(detail);
    } catch (err: unknown) {
      if (err instanceof PopMailAuthRequiredError) {
        setRequiresAuth(true);
        return;
      }
      setAlertMessage({
        type: 'error',
        title: 'Error al leer correo',
        message: err instanceof Error ? err.message : 'No se pudo descargar el correo.',
      });
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const handleToggleCheck = (uidl: string) => {
    setCheckedUidls(prev => {
      const next = new Set(prev);
      if (next.has(uidl)) next.delete(uidl);
      else next.add(uidl);
      return next;
    });
  };

  const handleToggleCheckAll = () => {
    const allChecked =
      filteredMessages.length > 0 && filteredMessages.every(m => checkedUidls.has(m.uidl));
    if (allChecked) {
      setCheckedUidls(new Set());
    } else {
      setCheckedUidls(new Set(filteredMessages.map(m => m.uidl)));
    }
  };

  const handleRequestDeleteSingle = (msg: Pick<PopMailSummary, 'uidl' | 'subject'>) => {
    setPendingDeleteUidls([msg.uidl]);
    setPendingDeleteLabel(`"${msg.subject}"`);
  };

  const handleRequestDeleteSelected = () => {
    const uidls = Array.from(checkedUidls);
    if (uidls.length === 0) return;
    setPendingDeleteUidls(uidls);
    setPendingDeleteLabel(
      uidls.length === 1 ? '1 correo seleccionado' : `${uidls.length} correos seleccionados`
    );
  };

  const handleConfirmDelete = async () => {
    if (pendingDeleteUidls.length === 0 || isDeleting) return;
    try {
      setIsDeleting(true);
      const result = await PopMailService.deleteMessages(currentAdminUser, pendingDeleteUidls);
      const deletedSet = new Set(result.deletedUidls);

      setMessages(prev => prev.filter(m => !deletedSet.has(m.uidl)));
      setTotalMessages(prev => Math.max(0, prev - result.deletedCount));
      setCheckedUidls(prev => {
        const next = new Set(prev);
        deletedSet.forEach(u => next.delete(u));
        return next;
      });
      if (selectedUidl && deletedSet.has(selectedUidl)) {
        setSelectedUidl(null);
        setSelectedDetail(null);
      }

      setPendingDeleteUidls([]);
      setAlertMessage({
        type: 'success',
        title: 'Correos eliminados del servidor POP3',
        message:
          result.deletedCount === 1
            ? 'El correo fue eliminado permanentemente del buzón.'
            : `Se eliminaron permanentemente ${result.deletedCount} correos del buzón.`,
      });
      await loadInbox(page);
    } catch (err: unknown) {
      if (err instanceof PopMailAuthRequiredError) {
        setPendingDeleteUidls([]);
        setRequiresAuth(true);
        return;
      }
      setAlertMessage({
        type: 'error',
        title: 'Error al eliminar',
        message: err instanceof Error ? err.message : 'No se pudo eliminar el correo en POP3.',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDownloadAttachment = async (
    message: PopMailDetail,
    att: PopMailAttachmentMeta
  ) => {
    try {
      setDownloadingAttIdx(att.index);
      const downloaded = await PopMailService.downloadAttachment(
        currentAdminUser,
        message.uidl,
        att.index
      );
      const binaryString = atob(downloaded.base64Content);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: downloaded.contentType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = downloaded.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      setAlertMessage({
        type: 'error',
        title: 'Error al descargar adjunto',
        message: err instanceof Error ? err.message : 'No fue posible descargar el archivo.',
      });
    } finally {
      setDownloadingAttIdx(null);
    }
  };

  const handleOpenNewCompose = () => {
    setComposeInitial(null);
    setIsComposeOpen(true);
  };

  const handleReplyToMessage = (message: PopMailDetail) => {
    const replyTarget =
      extractEmailAddress(message.replyTo) || extractEmailAddress(message.from);
    setComposeInitial({
      to: replyTarget,
      subject: buildReplySubject(message.subject),
      bodyText: buildReplyQuote(message),
      inReplyTo: message.messageId || undefined,
    });
    setIsComposeOpen(true);
  };

  const handleSendEmail = async (payload: SendPopMailPayload) => {
    try {
      setIsSending(true);
      const result = await PopMailService.sendMessage(currentAdminUser, payload);
      setIsComposeOpen(false);
      setComposeInitial(null);
      setAlertMessage({
        type: 'success',
        title: 'Correo enviado correctamente',
        message: `Mensaje enviado vía SMTP a ${result.recipientsCount} destinatario(s).`,
      });
    } catch (err: unknown) {
      if (err instanceof PopMailAuthRequiredError) {
        setIsComposeOpen(false);
        setRequiresAuth(true);
        return;
      }
      throw err;
    } finally {
      setIsSending(false);
    }
  };

  if (!isAuthorized) {
    return (
      <div className="max-w-xl mx-auto bg-white border border-rose-200 rounded-3xl p-8 text-center space-y-4 shadow-sm">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center">
          <AlertTriangle className="w-7 h-7 text-republicano-red" />
        </div>
        <h2 className="text-xl font-black font-display text-republicano-navy">
          Acceso Exclusivo Restringido
        </h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          La aplicación de gestión de correo POP3/SMTP está habilitada únicamente para el usuario administrador <strong>{POP_MAIL_ADMIN_RUT_DISPLAY}</strong>.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold font-condensed uppercase tracking-wider bg-republicano-navy hover:bg-republicano-blue text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver a Administración</span>
        </button>
      </div>
    );
  }

  if (requiresAuth) {
    return (
      <div className="py-6">
        <PopMailUnlockCard
          isSubmitting={isUnlocking}
          errorMessage={unlockError}
          onUnlock={handleUnlock}
          onBack={onBack}
          onClearError={() => setUnlockError(null)}
        />
      </div>
    );
  }

  const displayEmail = mailbox?.mailboxEmail || 'talentos@republicanosaraucania.cl';
  const displayServer = mailbox
    ? `POP3S ${mailbox.popHost}:${mailbox.popPort} • SMTP ${mailbox.smtpHost}:${mailbox.smtpPort}`
    : 'mail.republicanosaraucania.cl (POP3S 995 / SMTP 587)';

  return (
    <div className="space-y-5">
      {alertMessage && (
        <Alert
          type={alertMessage.type}
          title={alertMessage.title}
          message={alertMessage.message}
          onClose={() => setAlertMessage(null)}
        />
      )}

      {/* Encabezado del Cliente de Correo POP */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-republicano-navy via-republicano-blue to-republicano-dark p-5 sm:p-6 shadow-md border border-republicano-blue/40 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-republicano-red via-republicano-cyan to-republicano-blue"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/15 border border-white/25 text-[11px] font-bold font-condensed uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
                Exclusivo {POP_MAIL_ADMIN_RUT_DISPLAY}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-republicano-cyan/30 border border-sky-300/40 text-[11px] font-bold font-condensed uppercase tracking-wider">
                <Server className="w-3.5 h-3.5 text-sky-200" />
                {displayServer}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Mail className="w-6 h-6 text-sky-300 shrink-0" />
              <h1 className="text-xl sm:text-2xl font-black font-display tracking-tight truncate">
                Correo Institucional POP • {displayEmail}
              </h1>
            </div>
            <p className="text-xs text-blue-100/85">
              <strong>{totalMessages}</strong> mensaje(s) en el servidor POP3 • Espacio ocupado:{' '}
              <strong className="font-mono">{formatBytes(totalBytes)}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleOpenNewCompose}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold font-condensed uppercase tracking-wider bg-republicano-cyan hover:bg-sky-600 text-white border border-sky-300/60 shadow-sm transition-all cursor-pointer"
            >
              <PenSquare className="w-4 h-4 shrink-0" />
              <span>Redactar Correo</span>
            </button>

            <button
              type="button"
              onClick={() => loadInbox(page)}
              disabled={isLoadingList}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold font-condensed uppercase tracking-wider bg-white/95 hover:bg-white text-republicano-navy border border-white/60 shadow-sm transition-all cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 shrink-0 ${isLoadingList ? 'animate-spin' : ''}`} />
              <span>Actualizar</span>
            </button>

            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold font-condensed uppercase tracking-wider bg-white/10 hover:bg-white/20 text-white border border-white/25 transition-all cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Volver</span>
            </button>
          </div>
        </div>
      </section>

      {/* Panel dividido: Bandeja POP3 + Visor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-5">
          <PopMailListPane
            messages={filteredMessages}
            totalMessages={totalMessages}
            page={page}
            pageSize={DEFAULT_PAGE_SIZE}
            searchTerm={searchTerm}
            selectedUidl={selectedUidl}
            checkedUidls={checkedUidls}
            isLoading={isLoadingList}
            isDeleting={isDeleting}
            onSearchChange={setSearchTerm}
            onSelectMessage={handleSelectMessage}
            onToggleCheck={handleToggleCheck}
            onToggleCheckAll={handleToggleCheckAll}
            onRequestDeleteSingle={handleRequestDeleteSingle}
            onRequestDeleteSelected={handleRequestDeleteSelected}
            onPageChange={nextPage => loadInbox(nextPage)}
            onRefresh={() => loadInbox(page)}
          />
        </div>

        <div className="lg:col-span-7">
          <PopMailReaderPane
            message={selectedDetail}
            isLoading={isLoadingDetail}
            isDeleting={isDeleting}
            downloadingAttachmentIndex={downloadingAttIdx}
            onReply={handleReplyToMessage}
            onRequestDelete={handleRequestDeleteSingle}
            onDownloadAttachment={handleDownloadAttachment}
          />
        </div>
      </div>

      {/* Modal de redacción / respuesta */}
      <PopMailComposeModal
        isOpen={isComposeOpen}
        fromEmail={displayEmail}
        initialValues={composeInitial}
        isSending={isSending}
        onClose={() => setIsComposeOpen(false)}
        onSend={handleSendEmail}
      />

      {/* Modal de confirmación de eliminación POP3 */}
      <Modal
        isOpen={pendingDeleteUidls.length > 0}
        onClose={() => {
          if (!isDeleting) setPendingDeleteUidls([]);
        }}
        title="Confirmar Eliminación en Servidor POP3"
        maxWidth="md"
      >
        <div className="space-y-4">
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-republicano-red shrink-0 mt-0.5" />
            <div className="text-xs text-rose-900 leading-relaxed">
              <p className="font-bold text-sm mb-1">Esta acción es irreversible</p>
              Se eliminará permanentemente del servidor POP3 ({displayEmail}):{' '}
              <strong>{pendingDeleteLabel}</strong>.
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setPendingDeleteUidls([])}
              disabled={isDeleting}
              className="px-4 py-2 text-xs font-bold font-condensed uppercase tracking-wider text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold font-condensed uppercase tracking-wider bg-republicano-red hover:bg-republicano-crimson text-white rounded-xl shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              {isDeleting ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Eliminando...</span>
                </>
              ) : (
                <>
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Eliminar del Servidor</span>
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
