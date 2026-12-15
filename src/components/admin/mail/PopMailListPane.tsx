import React from 'react';
import {
  Search,
  Trash2,
  Paperclip,
  ChevronLeft,
  ChevronRight,
  Inbox,
  CheckSquare,
  Square,
} from 'lucide-react';
import type { PopMailSummary } from '../../../types/popMail.types';
import {
  extractDisplayName,
  formatBytes,
  formatMailDate,
} from '../../../utils/popMailUtils';
import { LoadingSpinner } from '../../common/LoadingSpinner';
import { EmptyState } from '../../common/EmptyState';

interface PopMailListPaneProps {
  messages: readonly PopMailSummary[];
  totalMessages: number;
  page: number;
  pageSize: number;
  searchTerm: string;
  selectedUidl: string | null;
  checkedUidls: ReadonlySet<string>;
  isLoading: boolean;
  isDeleting: boolean;
  onSearchChange: (value: string) => void;
  onSelectMessage: (msg: PopMailSummary) => void;
  onToggleCheck: (uidl: string) => void;
  onToggleCheckAll: () => void;
  onRequestDeleteSingle: (msg: PopMailSummary) => void;
  onRequestDeleteSelected: () => void;
  onPageChange: (nextPage: number) => void;
  onRefresh: () => void;
}

/**
 * Panel izquierdo de la bandeja POP3: búsqueda local, selección múltiple,
 * eliminación individual/masiva y paginación.
 */
export const PopMailListPane: React.FC<PopMailListPaneProps> = ({
  messages,
  totalMessages,
  page,
  pageSize,
  searchTerm,
  selectedUidl,
  checkedUidls,
  isLoading,
  isDeleting,
  onSearchChange,
  onSelectMessage,
  onToggleCheck,
  onToggleCheckAll,
  onRequestDeleteSingle,
  onRequestDeleteSelected,
  onPageChange,
  onRefresh,
}) => {
  const totalPages = Math.max(1, Math.ceil(totalMessages / pageSize));
  const allVisibleChecked =
    messages.length > 0 && messages.every(m => checkedUidls.has(m.uidl));

  return (
    <div className="bg-white border border-republicano-border rounded-2xl shadow-sm flex flex-col overflow-hidden min-h-[540px] max-h-[760px]">
      {/* Barra de búsqueda y acciones masivas */}
      <div className="p-3.5 border-b border-slate-200 bg-republicano-card space-y-2.5">
        <div className="relative">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 pointer-events-none">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            value={searchTerm}
            onChange={e => onSearchChange(e.target.value)}
            placeholder="Filtrar por remitente o asunto..."
            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-republicano-navy transition-all"
          />
        </div>

        <div className="flex items-center justify-between gap-2 text-xs">
          <button
            type="button"
            onClick={onToggleCheckAll}
            disabled={messages.length === 0 || isLoading}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-bold font-condensed uppercase tracking-wider text-[11px] text-slate-600 hover:bg-slate-200/70 transition-colors cursor-pointer disabled:opacity-40"
          >
            {allVisibleChecked ? (
              <CheckSquare className="w-3.5 h-3.5 text-republicano-navy" />
            ) : (
              <Square className="w-3.5 h-3.5 text-slate-400" />
            )}
            <span>{allVisibleChecked ? 'Quitar selección' : 'Seleccionar todos'}</span>
          </button>

          {checkedUidls.size > 0 && (
            <button
              type="button"
              onClick={onRequestDeleteSelected}
              disabled={isDeleting}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-bold font-condensed uppercase tracking-wider text-[11px] bg-republicano-red hover:bg-republicano-crimson text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Eliminar ({checkedUidls.size})</span>
            </button>
          )}
        </div>
      </div>

      {/* Listado de mensajes */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
        {isLoading ? (
          <div className="py-20 flex justify-center">
            <LoadingSpinner message="Consultando buzón POP3..." />
          </div>
        ) : messages.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Inbox className="w-7 h-7 text-slate-400" />}
              title={searchTerm ? 'Sin coincidencias' : 'Bandeja POP vacía'}
              description={
                searchTerm
                  ? `No se encontraron correos que coincidan con "${searchTerm}".`
                  : 'No hay mensajes almacenados en el servidor POP3 en este momento.'
              }
              actionText={searchTerm ? 'Limpiar búsqueda' : 'Actualizar bandeja'}
              onAction={() => (searchTerm ? onSearchChange('') : onRefresh())}
            />
          </div>
        ) : (
          messages.map(msg => {
            const isSelected = selectedUidl === msg.uidl;
            const isChecked = checkedUidls.has(msg.uidl);
            const senderName = extractDisplayName(msg.from);

            return (
              <div
                key={msg.uidl}
                className={`group flex items-start gap-2.5 px-3.5 py-3 transition-colors cursor-pointer border-l-4 ${
                  isSelected
                    ? 'bg-blue-50/80 border-l-republicano-cyan'
                    : 'bg-white hover:bg-slate-50 border-l-transparent'
                }`}
                onClick={() => onSelectMessage(msg)}
              >
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    onToggleCheck(msg.uidl);
                  }}
                  className="mt-0.5 text-slate-400 hover:text-republicano-navy cursor-pointer shrink-0"
                  aria-label={`Seleccionar correo ${msg.subject}`}
                >
                  {isChecked ? (
                    <CheckSquare className="w-4 h-4 text-republicano-navy" />
                  ) : (
                    <Square className="w-4 h-4" />
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs truncate ${
                        isSelected ? 'font-extrabold text-republicano-navy' : 'font-bold text-slate-900'
                      }`}
                      title={msg.from}
                    >
                      {senderName}
                    </span>
                    <span className="text-[10px] font-medium text-slate-400 whitespace-nowrap shrink-0">
                      {formatMailDate(msg.dateIso, msg.dateRaw)}
                    </span>
                  </div>

                  <p
                    className="text-xs font-semibold text-slate-700 truncate mt-0.5"
                    title={msg.subject}
                  >
                    {msg.subject}
                  </p>

                  <div className="flex items-center justify-between gap-2 mt-1">
                    <div className="flex items-center gap-2 text-[10px] text-slate-400">
                      <span className="font-mono">{formatBytes(msg.sizeBytes)}</span>
                      {msg.hasAttachments && (
                        <span className="inline-flex items-center gap-0.5 text-republicano-blue font-semibold">
                          <Paperclip className="w-3 h-3" /> Adjunto
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        onRequestDeleteSingle(msg);
                      }}
                      disabled={isDeleting}
                      className="opacity-70 group-hover:opacity-100 p-1 rounded-md text-slate-400 hover:text-republicano-red hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Eliminar correo del servidor POP3"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Paginación */}
      {totalPages > 1 && (
        <div className="px-3.5 py-2.5 border-t border-slate-200 bg-republicano-card flex items-center justify-between text-xs text-slate-600">
          <span className="font-medium">
            Página <strong>{page}</strong> de <strong>{totalPages}</strong>
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onPageChange(page - 1)}
              disabled={page <= 1 || isLoading}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              aria-label="Página anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onPageChange(page + 1)}
              disabled={page >= totalPages || isLoading}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              aria-label="Página siguiente"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
