import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Download,
  FileJson,
  Eye,
  EyeOff,
  Copy,
  Check,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { Badge } from '../common/Badge';
import {
  BulkPasswordPolicyConfig,
  BulkPasswordResetResultItem,
  EnrichedBulkPasswordCandidate,
  buildBulkCredentialsCsv,
} from '../../utils/bulkPasswordGenerator';
import { downloadCsvFile, downloadJsonFile } from '../../utils/fileDownload';

interface BulkPasswordResultsModalProps {
  isOpen: boolean;
  phase: 'confirm' | 'running' | 'results';
  selectedTargets: readonly EnrichedBulkPasswordCandidate[];
  policy: BulkPasswordPolicyConfig;
  progress: { processed: number; total: number };
  results: readonly BulkPasswordResetResultItem[];
  onClose: () => void;
  onConfirmExecute: () => void;
}

export const BulkPasswordResultsModal: React.FC<BulkPasswordResultsModalProps> = ({
  isOpen,
  phase,
  selectedTargets,
  policy,
  progress,
  results,
  onClose,
  onConfirmExecute,
}) => {
  const [showPasswords, setShowPasswords] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const roleSummary = selectedTargets.reduce(
    (acc, item) => {
      acc[item.normalizedRole] = (acc[item.normalizedRole] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  const statusSummary = selectedTargets.reduce(
    (acc, item) => {
      const label = item.activity.statusLabel;
      acc[label] = (acc[label] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  const successCount = results.filter(r => r.success).length;
  const errorCount = results.length - successCount;
  const progressPercent =
    progress.total > 0 ? Math.round((progress.processed / progress.total) * 100) : 0;

  const formatTimestampForFile = () => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
  };

  const handleDownloadCsv = () => {
    const csv = buildBulkCredentialsCsv(results);
    downloadCsvFile(csv, `cambio_masivo_claves_${formatTimestampForFile()}.csv`);
  };

  const handleDownloadJson = () => {
    const payload = {
      generated_at: new Date().toISOString(),
      policy,
      summary: {
        total: results.length,
        updated: successCount,
        failed: errorCount,
      },
      records: results,
    };
    downloadJsonFile(
      JSON.stringify(payload, null, 2),
      `cambio_masivo_claves_${formatTimestampForFile()}.json`
    );
  };

  const handleCopyPassword = async (item: BulkPasswordResetResultItem) => {
    if (!item.generatedPassword) return;
    try {
      await navigator.clipboard.writeText(item.generatedPassword);
      setCopiedId(item.userId);
      setTimeout(() => setCopiedId(prev => (prev === item.userId ? null : prev)), 2000);
    } catch {
      // Fallback silencioso si el portapapeles no está disponible
    }
  };

  const modalTitle =
    phase === 'confirm'
      ? 'Confirmar Cambio Masivo de Contraseñas'
      : phase === 'running'
        ? 'Aplicando Cambio Masivo de Contraseñas...'
        : 'Resultados del Cambio Masivo de Contraseñas';

  return (
    <Modal
      isOpen={isOpen}
      onClose={phase === 'running' ? () => {} : onClose}
      title={modalTitle}
      maxWidth={phase === 'results' ? '4xl' : 'lg'}
    >
      {phase === 'confirm' && (
        <div className="space-y-4 text-xs">
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-amber-900">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">
                Se actualizará la contraseña de {selectedTargets.length}{' '}
                {selectedTargets.length === 1 ? 'usuario' : 'usuarios'} en forma inmediata.
              </p>
              <p className="text-amber-800">
                Cada usuario recibirá una clave única generada aleatoriamente sin partes de su
                nombre, RUT ni correo. Al finalizar podrá descargar el archivo CSV o JSON con las
                nuevas credenciales.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
              <span className="block text-[11px] font-bold font-condensed uppercase tracking-wider text-republicano-navy">
                Distribución por Tipo de Usuario
              </span>
              <div className="space-y-1">
                {Object.entries(roleSummary).map(([role, count]) => (
                  <div key={role} className="flex items-center justify-between">
                    <span className="text-slate-700 font-medium">{role}</span>
                    <span className="font-mono font-bold text-republicano-navy">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
              <span className="block text-[11px] font-bold font-condensed uppercase tracking-wider text-republicano-navy">
                Distribución por Estado de Datos
              </span>
              <div className="space-y-1">
                {Object.entries(statusSummary).map(([label, count]) => (
                  <div key={label} className="flex items-center justify-between">
                    <span className="text-slate-700 font-medium">{label}</span>
                    <span className="font-mono font-bold text-republicano-navy">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-3.5 space-y-1 text-republicano-navy">
            <span className="block text-[11px] font-bold font-condensed uppercase tracking-wider">
              Política aplicada
            </span>
            <p className="font-medium">
              Largo: <strong>{policy.length} caracteres</strong> · Conjuntos:{' '}
              {[
                policy.includeUppercase && 'Mayúsculas',
                policy.includeLowercase && 'Minúsculas',
                policy.includeNumbers && 'Números',
                policy.includeSpecialChars && 'Especiales',
              ]
                .filter(Boolean)
                .join(', ')}
            </p>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="btn-republicano-secondary px-5 py-2 font-bold font-condensed uppercase tracking-wider text-xs rounded-lg cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={onConfirmExecute}
              className="inline-flex items-center gap-2 px-5 py-2.5 font-bold font-condensed uppercase tracking-wider text-xs rounded-lg bg-republicano-red hover:bg-republicano-crimson text-white shadow-sm hover:shadow-md transition-all cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>Confirmar y Aplicar ({selectedTargets.length})</span>
            </button>
          </div>
        </div>
      )}

      {phase === 'running' && (
        <div className="py-6 space-y-4 text-center">
          <div className="w-12 h-12 rounded-2xl bg-republicano-navy/10 text-republicano-navy mx-auto flex items-center justify-center">
            <RefreshCw className="w-6 h-6 animate-spin" />
          </div>
          <div>
            <p className="text-sm font-bold text-republicano-navy">
              Actualizando contraseñas de forma segura...
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Procesados <strong>{progress.processed}</strong> de{' '}
              <strong>{progress.total}</strong> usuarios ({progressPercent}%). No cierre esta
              ventana.
            </p>
          </div>
          <div className="w-full h-3 rounded-full bg-slate-200 overflow-hidden">
            <div
              className="h-full bg-republicano-blue transition-all duration-200"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      )}

      {phase === 'results' && (
        <div className="space-y-4 text-xs">
          {/* Resumen y botones de exportación */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-1.5 text-emerald-700 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Actualizadas: {successCount}</span>
              </div>
              {errorCount > 0 && (
                <div className="flex items-center gap-1.5 text-red-700 font-bold">
                  <XCircle className="w-4 h-4 text-red-600" />
                  <span>Con error: {errorCount}</span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPasswords(prev => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold font-condensed uppercase tracking-wider text-[11px] cursor-pointer"
              >
                {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showPasswords ? 'Ocultar Claves' : 'Mostrar Claves'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold font-condensed uppercase tracking-wider text-[11px] shadow-xs cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar CSV (Excel)</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadJson}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-republicano-navy hover:bg-republicano-blue text-white font-bold font-condensed uppercase tracking-wider text-[11px] shadow-xs cursor-pointer"
              >
                <FileJson className="w-3.5 h-3.5" />
                <span>Descargar JSON</span>
              </button>
            </div>
          </div>

          {/* Tabla de resultados con scroll */}
          <div className="border border-slate-200 rounded-xl overflow-hidden max-h-[360px] overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-republicano-light sticky top-0 z-10 border-b border-slate-200 text-[11px] font-bold font-condensed uppercase tracking-wider text-republicano-navy">
                <tr>
                  <th className="px-3 py-2.5">RUT</th>
                  <th className="px-3 py-2.5">Nombre</th>
                  <th className="px-3 py-2.5">Rol</th>
                  <th className="px-3 py-2.5">Nueva Contraseña</th>
                  <th className="px-3 py-2.5 text-center">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {results.map(item => (
                  <tr key={item.userId} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-mono font-bold text-slate-800 whitespace-nowrap">
                      {item.rut}
                    </td>
                    <td className="px-3 py-2 max-w-[180px] truncate" title={item.nombre}>
                      <span className="font-semibold text-slate-900">{item.nombre}</span>
                      <span className="block text-[10px] text-slate-400 truncate">{item.email}</span>
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <Badge
                        variant={
                          item.rol === 'Administrador'
                            ? 'red'
                            : item.rol === 'Reclutador'
                              ? 'amber'
                              : 'blue'
                        }
                        size="sm"
                      >
                        {item.rol}
                      </Badge>
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {item.success ? (
                        <div className="inline-flex items-center gap-1.5">
                          <span className="font-mono font-bold text-republicano-navy bg-slate-100 px-2 py-0.5 rounded">
                            {showPasswords ? item.generatedPassword : '••••••••••••'}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyPassword(item)}
                            className="p-1 rounded hover:bg-slate-200 text-slate-500 hover:text-republicano-navy cursor-pointer"
                            title="Copiar contraseña"
                          >
                            {copiedId === item.userId ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      ) : (
                        <span className="text-red-600 text-[11px]">{item.errorMessage}</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-center whitespace-nowrap">
                      {item.success ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-bold text-[11px]">
                          <CheckCircle2 className="w-3.5 h-3.5" /> OK
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-red-700 font-bold text-[11px]">
                          <XCircle className="w-3.5 h-3.5" /> Error
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
            <button
              type="button"
              onClick={onClose}
              className="btn-republicano-primary px-6 py-2 font-bold font-condensed uppercase tracking-wider text-xs rounded-lg cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
};
