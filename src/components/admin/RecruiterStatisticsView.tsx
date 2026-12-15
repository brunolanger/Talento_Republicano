import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { CandidateTrackingService } from '../../services/candidateTrackingService';
import { AdminService } from '../../services/adminService';
import { PRIVILEGED_ADMIN_RUTS_DISPLAY } from '../../utils/userSecurity';
import { aggregateClickLogs } from '../../utils/trackingCalculations';
import { CompleteCandidateProfile } from '../../types/curriculum.types';
import {
  CandidateClickLogEntry,
  UserLoginLogEntry,
  CandidateClickSummary,
  OverallClickMetrics,
  AccountCreatorInfo,
} from '../../types/tracking.types';
import { CandidateClickDetailModal } from './CandidateClickDetailModal';
import { FirstLoginDashboard } from './FirstLoginDashboard';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { EmptyState } from '../common/EmptyState';
import { 
  PieChart, 
  RefreshCw, 
  Search, 
  Eye, 
  Users, 
  MousePointerClick, 
  UserCheck, 
  TrendingUp,
  Fingerprint,
  Calendar,
  Lock,
  LogIn
} from 'lucide-react';

export const RecruiterStatisticsView: React.FC = () => {
  const { user } = useAuth();
  const [summaries, setSummaries] = useState<CandidateClickSummary[]>([]);
  const [allCandidates, setAllCandidates] = useState<CompleteCandidateProfile[]>([]);
  const [clickLogs, setClickLogs] = useState<CandidateClickLogEntry[]>([]);
  const [loginLogs, setLoginLogs] = useState<UserLoginLogEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedSummary, setSelectedSummary] = useState<CandidateClickSummary | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState<boolean>(false);

  const loadData = async () => {
    try {
      setLoading(true);
      // Obtener perfiles, logs de clics y logs de ingresos en una sola ronda paralela
      const [fetchedCandidates, fetchedClickLogs, fetchedLoginLogs] = await Promise.all([
        AdminService.getAllCandidates().catch(() => [] as CompleteCandidateProfile[]),
        CandidateTrackingService.getAllLogs().catch(() => [] as CandidateClickLogEntry[]),
        CandidateTrackingService.getAllLoginLogs().catch(() => [] as UserLoginLogEntry[]),
      ]);

      const candidatesMap = new Map<string, string>();
      const creatorsMap = new Map<string, AccountCreatorInfo>();

      fetchedCandidates.forEach(c => {
        const rut = (c.datosPersonales?.rut || c.user_rut || '').trim().toUpperCase();
        if (rut) {
          const dp = c.datosPersonales;
          const fullName = dp
            ? `${dp.nombres} ${dp.apellido_paterno} ${dp.apellido_materno || ''}`.trim()
            : c.username;
          candidatesMap.set(rut, fullName);

          if (c.created_by_rut || c.created_by_username || c.created_by_email) {
            creatorsMap.set(rut, {
              adminId: c.created_by_id,
              adminRut: c.created_by_rut || '',
              adminUsername: c.created_by_username || 'Administrador',
              adminEmail: c.created_by_email || '',
              createdAt: c.created_at,
            });
          }
        }
      });

      const data = aggregateClickLogs(
        fetchedClickLogs,
        candidatesMap,
        fetchedLoginLogs,
        creatorsMap
      );
      setAllCandidates(fetchedCandidates);
      setClickLogs(fetchedClickLogs);
      setLoginLogs(fetchedLoginLogs);
      setSummaries(data);
    } catch (err) {
      console.error('Error cargando estadísticas de clics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Métricas generales
  const metrics: OverallClickMetrics = useMemo(() => {
    return CandidateTrackingService.calculateOverallMetrics(summaries);
  }, [summaries]);

  // Filtro de búsqueda
  const filteredSummaries = useMemo(() => {
    if (!searchTerm.trim()) return summaries;
    const term = searchTerm.toLowerCase().trim();
    return summaries.filter(s =>
      s.rut.toLowerCase().includes(term) ||
      s.nombreCompleto.toLowerCase().includes(term) ||
      s.clicksByRecruiter.some(r => r.reclutadorUsername.toLowerCase().includes(term))
    );
  }, [summaries, searchTerm]);

  const handleOpenDetail = (summary: CandidateClickSummary) => {
    setSelectedSummary(summary);
    setIsDetailOpen(true);
  };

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
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Encabezado */}
      <div className="bg-white border border-republicano-border rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 text-republicano-red text-xs font-bold font-condensed tracking-wider uppercase border border-red-100">
              <PieChart className="w-3.5 h-3.5 text-republicano-red" />
              Auditoría y Estadísticas de Clics
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200">
              <Lock className="w-3 h-3 text-republicano-navy" />
              Exclusivo Administrador: {user?.rut || PRIVILEGED_ADMIN_RUTS_DISPLAY.join(' / ')}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black font-display text-republicano-navy tracking-tight">
            Estadísticas de Visualización por Reclutador
          </h1>
          <p className="text-xs text-republicano-gray mt-1 max-w-3xl">
            Registro cronológico y analítico de postulantes consultados por el equipo de reclutamiento. Monitorea cuántas veces ha sido visto cada candidato y quién lo consultó.
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="btn-republicano-secondary inline-flex items-center gap-2 px-5 py-2.5 font-bold font-condensed uppercase tracking-wider text-xs rounded-full transition-colors self-start md:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Actualizar Datos</span>
        </button>
      </div>

      {/* Informe Dashboard: Gráfica de Líneas de Primeros Ingresos (Día / Semana / Mes) */}
      <FirstLoginDashboard
        candidates={allCandidates}
        clickLogs={clickLogs}
        loginLogs={loginLogs}
        loading={loading}
      />

      {/* 5 Tarjetas de Métricas Generales */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-republicano-border rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-red-50 text-republicano-red flex items-center justify-center flex-shrink-0">
            <MousePointerClick className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold font-condensed text-slate-400 uppercase tracking-wider block">
              Total Clics / Vistas
            </span>
            <span className="text-3xl font-black font-display text-republicano-navy block mt-0.5">
              {metrics.totalClicks}
            </span>
          </div>
        </div>

        <div className="bg-white border border-republicano-border rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-republicano-navy flex items-center justify-center flex-shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold font-condensed text-slate-400 uppercase tracking-wider block">
              Postulantes Vistos
            </span>
            <span className="text-3xl font-black font-display text-republicano-navy block mt-0.5">
              {metrics.totalCandidatesViewed}
            </span>
          </div>
        </div>

        <div className="bg-white border border-republicano-border rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center flex-shrink-0">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold font-condensed text-slate-400 uppercase tracking-wider block">
              Reclutadores Activos
            </span>
            <span className="text-3xl font-black font-display text-emerald-800 block mt-0.5">
              {metrics.totalActiveRecruiters}
            </span>
          </div>
        </div>

        <div className="bg-white border border-republicano-border rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center flex-shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold font-condensed text-slate-400 uppercase tracking-wider block">
              Promedio Clics / Postulante
            </span>
            <span className="text-3xl font-black font-display text-amber-800 block mt-0.5">
              {metrics.avgClicksPerCandidate}
            </span>
          </div>
        </div>

        <div className="bg-white border border-republicano-border rounded-2xl p-5 shadow-xs flex items-center gap-4 col-span-2 md:col-span-1">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-700 flex items-center justify-center flex-shrink-0">
            <LogIn className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold font-condensed text-slate-400 uppercase tracking-wider block">
              Ingresos de Usuarios
            </span>
            <span className="text-3xl font-black font-display text-indigo-800 block mt-0.5">
              {metrics.totalUserLogins}
            </span>
          </div>
        </div>
      </div>

      {/* Barra de Filtro y Búsqueda */}
      <div className="bg-white border border-republicano-border rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-96">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Buscar por RUT o Nombre de Postulante..."
            className="w-full pl-9 pr-3 py-2 bg-republicano-light border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-republicano-navy focus:bg-white text-slate-800 font-medium"
          />
        </div>

        <div className="text-xs font-bold font-condensed uppercase tracking-wider text-slate-500 self-end sm:self-center">
          Mostrando {filteredSummaries.length} de {summaries.length} postulantes consultados
        </div>
      </div>

      {/* Tabla Principal */}
      <div className="bg-white border border-republicano-border rounded-3xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 flex justify-center">
            <LoadingSpinner message="Cargando estadísticas de auditoría y clics..." />
          </div>
        ) : summaries.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="Aún no se registran clics de reclutadores"
              description="Cuando los reclutadores visualicen fichas de postulantes en el módulo de Reclutamiento, las estadísticas y auditoría aparecerán reflejadas aquí automáticamente."
            />
          </div>
        ) : filteredSummaries.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-xs py-16">
            No se encontraron postulantes que coincidan con la búsqueda "<strong>{searchTerm}</strong>".
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-black font-condensed uppercase tracking-wider text-republicano-navy">
                  <th className="py-4 px-5">RUT</th>
                  <th className="py-4 px-5">Nombre Completo</th>
                  <th className="py-4 px-5 text-center">N° Veces Click por Reclutador</th>
                  <th className="py-4 px-5 text-center">N° Ingresos Usuario</th>
                  <th className="py-4 px-5">Fecha de Click</th>
                  <th className="py-4 px-5 text-right">Ver Detalles</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-sans">
                {filteredSummaries.map(item => (
                  <tr
                    key={item.rut}
                    className="hover:bg-slate-50/60 transition-colors group"
                  >
                    {/* RUT */}
                    <td className="py-4 px-5 font-mono font-bold text-slate-700 whitespace-nowrap">
                      <span className="flex items-center gap-1.5">
                        <Fingerprint className="w-3.5 h-3.5 text-slate-400 group-hover:text-republicano-navy transition-colors" />
                        {item.rut}
                      </span>
                    </td>

                    {/* Nombre Completo */}
                    <td className="py-4 px-5 font-bold font-display text-republicano-navy text-sm">
                      {item.nombreCompleto}
                    </td>

                    {/* N° Veces Click por Reclutador */}
                    <td className="py-4 px-5 text-center whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-black font-condensed tracking-wider shadow-2xs ${
                          item.totalClicks > 0
                            ? 'bg-blue-50 text-republicano-navy border-blue-200'
                            : 'bg-slate-50 text-slate-400 border-slate-200'
                        }`}
                      >
                        <MousePointerClick className="w-3.5 h-3.5" />
                        <span>{item.totalClicks}</span>
                        <span className="text-[10px] text-slate-400 font-semibold">
                          ({item.uniqueRecruitersCount} {item.uniqueRecruitersCount === 1 ? 'reclutador' : 'reclutadores'})
                        </span>
                      </span>
                    </td>

                    {/* N° Ingresos del Propio Usuario */}
                    <td className="py-4 px-5 text-center whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-black font-condensed tracking-wider shadow-2xs ${
                          item.totalUserLogins > 0
                            ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                            : 'bg-slate-50 text-slate-400 border-slate-200'
                        }`}
                        title={
                          item.ultimaFechaIngreso
                            ? `Último ingreso del usuario: ${formatDate(item.ultimaFechaIngreso)}`
                            : 'Sin ingresos registrados aún'
                        }
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        <span>{item.totalUserLogins}</span>
                        <span className="text-[10px] font-semibold opacity-80">
                          {item.totalUserLogins === 1 ? 'ingreso' : 'ingresos'}
                        </span>
                      </span>
                    </td>

                    {/* Fecha de Click */}
                    <td className="py-4 px-5 text-slate-600 whitespace-nowrap">
                      {item.ultimaFechaClick ? (
                        <span className="inline-flex items-center gap-1.5 font-medium text-xs">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          {formatDate(item.ultimaFechaClick)}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic text-xs">Sin clics</span>
                      )}
                    </td>

                    {/* Ver Detalles */}
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleOpenDetail(item)}
                        className="btn-republicano-secondary inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold font-condensed uppercase tracking-wider cursor-pointer shadow-2xs hover:shadow-xs transition-all"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Ver Detalles</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Detalle de Clics */}
      <CandidateClickDetailModal
        summary={selectedSummary}
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
      />
    </div>
  );
};
