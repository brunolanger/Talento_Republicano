import React from 'react';
import { Modal } from '../common/Modal';
import { Badge } from '../common/Badge';
import { CandidateClickSummary } from '../../types/tracking.types';
import { 
  Users, 
  Calendar, 
  Clock, 
  UserCheck, 
  Eye, 
  Shield, 
  Mail,
  Fingerprint,
  LogIn,
  UserCog
} from 'lucide-react';

interface CandidateClickDetailModalProps {
  summary: CandidateClickSummary | null;
  isOpen: boolean;
  onClose: () => void;
}

export const CandidateClickDetailModal: React.FC<CandidateClickDetailModalProps> = ({
  summary,
  isOpen,
  onClose,
}) => {
  if (!summary) return null;

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleString('es-CL', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Auditoría de Clics y Vistas de Ficha"
      maxWidth="4xl"
    >
      <div className="p-6 space-y-6">
        {/* Cabecera del Candidato */}
        <div className="bg-republicano-light/60 border border-republicano-border rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold font-condensed uppercase tracking-wider text-slate-400 block mb-0.5">
              Postulante Seleccionado
            </span>
            <h3 className="text-xl font-black font-display text-republicano-navy">
              {summary.nombreCompleto}
            </h3>
            <p className="text-xs font-mono text-slate-500 mt-0.5 flex items-center gap-1.5">
              <Fingerprint className="w-3.5 h-3.5 text-republicano-navy" />
              <span>RUT: {summary.rut}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3.5 py-1.5 rounded-full bg-blue-50 text-republicano-navy border border-blue-200 text-xs font-black font-condensed tracking-wider uppercase inline-flex items-center gap-1.5 shadow-2xs">
              <Eye className="w-4 h-4 text-republicano-navy" />
              <span>{summary.totalClicks} {summary.totalClicks === 1 ? 'Clic Total' : 'Clics Totales'}</span>
            </span>
            <span className="px-3.5 py-1.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 text-xs font-black font-condensed tracking-wider uppercase inline-flex items-center gap-1.5 shadow-2xs">
              <LogIn className="w-4 h-4 text-indigo-700" />
              <span>{summary.totalUserLogins} {summary.totalUserLogins === 1 ? 'Ingreso Usuario' : 'Ingresos Usuario'}</span>
            </span>
          </div>
        </div>

        {/* 4 Tarjetas Resumen */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-republicano-navy flex items-center justify-center flex-shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold font-condensed text-slate-400 uppercase tracking-wider block">
                Reclutadores Únicos
              </span>
              <span className="text-lg font-black font-display text-republicano-navy">
                {summary.uniqueRecruitersCount}
              </span>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center flex-shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold font-condensed text-slate-400 uppercase tracking-wider block">
                Última Visualización
              </span>
              <span className="text-xs font-bold font-sans text-slate-700 block">
                {summary.ultimaFechaClick ? formatDate(summary.ultimaFechaClick) : 'Sin clics'}
              </span>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center flex-shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold font-condensed text-slate-400 uppercase tracking-wider block">
                Primer Clic Registrado
              </span>
              <span className="text-xs font-bold font-sans text-slate-700 block">
                {summary.primerClick ? formatDate(summary.primerClick) : 'Sin clics'}
              </span>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center flex-shrink-0">
              <LogIn className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold font-condensed text-slate-400 uppercase tracking-wider block">
                Último Ingreso Usuario
              </span>
              <span className="text-xs font-bold font-sans text-slate-700 block">
                {summary.ultimaFechaIngreso ? formatDate(summary.ultimaFechaIngreso) : 'Sin ingresos'}
              </span>
            </div>
          </div>
        </div>

        {/* Sección: Usuario Administrador Creador de la Cuenta */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-red-50 text-republicano-red border border-red-100 flex items-center justify-center flex-shrink-0">
              <UserCog className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-black font-condensed uppercase tracking-wider text-slate-400">
                  Administrador Creador de la Cuenta
                </span>
                {summary.createdByAdmin && (
                  <Badge variant="red" size="sm">Administrador</Badge>
                )}
              </div>

              {summary.createdByAdmin ? (
                <div className="mt-1 space-y-0.5">
                  <p className="text-sm font-black font-display text-republicano-navy truncate">
                    {summary.createdByAdmin.adminFullName || summary.createdByAdmin.adminUsername}
                    {summary.createdByAdmin.adminFullName &&
                      summary.createdByAdmin.adminUsername &&
                      summary.createdByAdmin.adminFullName.toLowerCase() !==
                        summary.createdByAdmin.adminUsername.toLowerCase() && (
                        <span className="ml-1.5 text-xs font-semibold text-slate-500 font-sans">
                          ({summary.createdByAdmin.adminUsername})
                        </span>
                      )}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                    {summary.createdByAdmin.adminRut && (
                      <span className="font-mono font-semibold text-slate-600">
                        RUT: {summary.createdByAdmin.adminRut}
                      </span>
                    )}
                    {summary.createdByAdmin.adminEmail && (
                      <span className="inline-flex items-center gap-1 truncate">
                        <Mail className="w-3 h-3 text-slate-400" />
                        {summary.createdByAdmin.adminEmail}
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic mt-1">
                  No registrado (cuenta creada previamente o mediante registro público).
                </p>
              )}
            </div>
          </div>

          {summary.createdByAdmin?.createdAt && (
            <div className="text-left sm:text-right flex-shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-200">
              <span className="text-[10px] font-bold font-condensed uppercase tracking-wider text-slate-400 block">
                Fecha de Creación
              </span>
              <span className="text-xs font-bold text-slate-700 inline-flex items-center gap-1 mt-0.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                {formatDate(summary.createdByAdmin.createdAt)}
              </span>
            </div>
          )}
        </div>

        {/* Sección: Desglose por Reclutador */}
        <div className="space-y-3">
          <h4 className="text-xs font-black font-condensed uppercase tracking-wider text-republicano-navy flex items-center gap-1.5">
            <UserCheck className="w-4 h-4 text-republicano-navy" />
            <span>Desglose de Clics por Reclutador</span>
          </h4>

          {summary.clicksByRecruiter.length === 0 ? (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-500 text-center">
              Este usuario aún no registra visualizaciones por parte de reclutadores.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {summary.clicksByRecruiter.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold font-display text-republicano-navy truncate">
                        {item.reclutadorUsername}
                      </span>
                      <Badge variant={item.reclutadorRol === 'Administrador' ? 'red' : 'amber'} size="sm">
                        {item.reclutadorRol || 'Reclutador'}
                      </Badge>
                    </div>
                    <div className="flex flex-col text-[11px] text-slate-500 mt-1 space-y-0.5">
                      {item.reclutadorRut && (
                        <span className="font-mono">RUT: {item.reclutadorRut}</span>
                      )}
                      {item.reclutadorEmail && (
                        <span className="truncate flex items-center gap-1 text-[10px]">
                          <Mail className="w-3 h-3 text-slate-400" />
                          {item.reclutadorEmail}
                        </span>
                      )}
                      <span className="text-[10px] text-slate-400">
                        Último clic: {formatDate(item.lastClick)}
                      </span>
                    </div>
                  </div>

                  <div className="text-right flex-shrink-0">
                    <span className="text-2xl font-black font-display text-republicano-navy block">
                      {item.count}
                    </span>
                    <span className="text-[10px] font-bold font-condensed uppercase tracking-wider text-slate-400 block">
                      {item.count === 1 ? 'clic' : 'clics'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sección: Historial Cronológico de Clics */}
        <div className="space-y-3">
          <h4 className="text-xs font-black font-condensed uppercase tracking-wider text-republicano-navy flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-republicano-navy" />
            <span>Historial Cronológico de Clics ({summary.logs.length})</span>
          </h4>

          {summary.logs.length === 0 ? (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-500 text-center">
              No hay clics de reclutadores registrados para este postulante.
            </div>
          ) : (
            <div className="border border-slate-200 rounded-xl overflow-hidden max-h-56 overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-100 text-slate-600 font-condensed uppercase tracking-wider text-[11px] sticky top-0 z-10 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 font-bold">#</th>
                    <th className="py-2.5 px-3 font-bold">Fecha y Hora</th>
                    <th className="py-2.5 px-3 font-bold">Reclutador</th>
                    <th className="py-2.5 px-3 font-bold">RUT Reclutador</th>
                    <th className="py-2.5 px-3 font-bold">Rol</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {summary.logs.map((log, index) => (
                    <tr key={log.id || index} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2 px-3 text-slate-400 font-mono text-[11px]">
                        {summary.logs.length - index}
                      </td>
                      <td className="py-2 px-3 text-slate-700 font-medium">
                        {formatDate(log.created_at)}
                      </td>
                      <td className="py-2 px-3 text-republicano-navy font-bold">
                        {log.reclutador_username}
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-600">
                        {log.reclutador_rut || '-'}
                      </td>
                      <td className="py-2 px-3">
                        <Badge variant={log.reclutador_rol === 'Administrador' ? 'red' : 'amber'} size="sm">
                          {log.reclutador_rol || 'Reclutador'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Sección: Historial Cronológico de Ingresos del Propio Usuario */}
        <div className="space-y-3">
          <h4 className="text-xs font-black font-condensed uppercase tracking-wider text-indigo-800 flex items-center gap-1.5">
            <LogIn className="w-4 h-4 text-indigo-700" />
            <span>Historial de Ingresos del Propio Usuario ({summary.loginLogs.length})</span>
          </h4>

          {summary.loginLogs.length === 0 ? (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-500 text-center">
              Aún no se registran ingresos de este usuario a la plataforma.
            </div>
          ) : (
            <div className="border border-indigo-200 rounded-xl overflow-hidden max-h-56 overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-indigo-50 text-indigo-900 font-condensed uppercase tracking-wider text-[11px] sticky top-0 z-10 border-b border-indigo-200">
                  <tr>
                    <th className="py-2.5 px-3 font-bold">#</th>
                    <th className="py-2.5 px-3 font-bold">Fecha y Hora de Ingreso</th>
                    <th className="py-2.5 px-3 font-bold">Usuario</th>
                    <th className="py-2.5 px-3 font-bold">Correo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {summary.loginLogs.map((entry, index) => (
                    <tr key={entry.id || index} className="hover:bg-indigo-50/40 transition-colors">
                      <td className="py-2 px-3 text-slate-400 font-mono text-[11px]">
                        {summary.loginLogs.length - index}
                      </td>
                      <td className="py-2 px-3 text-slate-700 font-medium">
                        {formatDate(entry.created_at)}
                      </td>
                      <td className="py-2 px-3 text-republicano-navy font-bold">
                        {entry.usuario_username || summary.nombreCompleto}
                      </td>
                      <td className="py-2 px-3 text-slate-600">
                        {entry.usuario_email || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Botón de Cierre */}
        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="btn-republicano-secondary px-5 py-2 rounded-full text-xs font-bold font-condensed uppercase tracking-wider cursor-pointer"
          >
            Cerrar Detalle
          </button>
        </div>
      </div>
    </Modal>
  );
};
