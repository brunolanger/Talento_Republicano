import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  Calendar,
  Users,
  UserCheck,
  Award,
  Download,
  ChevronDown,
  ChevronUp,
  Layers,
} from 'lucide-react';
import { CompleteCandidateProfile } from '../../types/curriculum.types';
import { CandidateClickLogEntry, UserLoginLogEntry } from '../../types/tracking.types';
import {
  TimeGranularity,
  buildFirstLoginDashboardData,
  buildFirstEntriesCsv,
  formatDayKeyDisplay,
} from '../../utils/firstLoginAnalytics';
import { downloadCsvFile } from '../../utils/fileDownload';
import { Badge } from '../common/Badge';
import { LoadingSpinner } from '../common/LoadingSpinner';

interface FirstLoginDashboardProps {
  candidates: readonly CompleteCandidateProfile[];
  clickLogs: readonly CandidateClickLogEntry[];
  loginLogs: readonly UserLoginLogEntry[];
  loading: boolean;
}

const CHART_WIDTH = 860;
const CHART_HEIGHT = 270;
const PAD_LEFT = 48;
const PAD_RIGHT = 24;
const PAD_TOP = 20;
const PAD_BOTTOM = 44;

const SERIES_COLORS = Object.freeze({
  usuarios: '#2b456d',
  reclutadores: '#d97706',
  total: '#ad0e24',
});

const GRANULARITY_OPTIONS: readonly { id: TimeGranularity; label: string; axisLabel: string }[] = [
  { id: 'day', label: 'Por Día', axisLabel: 'Fecha (Día)' },
  { id: 'week', label: 'Por Semana', axisLabel: 'Fecha (Semana)' },
  { id: 'month', label: 'Por Mes', axisLabel: 'Fecha (Mes)' },
];

export const FirstLoginDashboard: React.FC<FirstLoginDashboardProps> = ({
  candidates,
  clickLogs,
  loginLogs,
  loading,
}) => {
  const [granularity, setGranularity] = useState<TimeGranularity>('day');
  const [showUsuarios, setShowUsuarios] = useState<boolean>(true);
  const [showReclutadores, setShowReclutadores] = useState<boolean>(true);
  const [showTotal, setShowTotal] = useState<boolean>(true);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [showDetailTable, setShowDetailTable] = useState<boolean>(false);
  const [detailTab, setDetailTab] = useState<'periods' | 'records'>('periods');

  const dashboard = useMemo(
    () => buildFirstLoginDashboardData(candidates, clickLogs, loginLogs, granularity),
    [candidates, clickLogs, loginLogs, granularity]
  );

  const { points, records } = dashboard;

  // Escala del eje Y (siempre enteros limpios)
  const yMax = useMemo(() => {
    if (points.length === 0) return 4;
    let maxVal = 0;
    for (const pt of points) {
      if (showTotal) maxVal = Math.max(maxVal, pt.total);
      if (showUsuarios) maxVal = Math.max(maxVal, pt.usuarios);
      if (showReclutadores) maxVal = Math.max(maxVal, pt.reclutadores);
    }
    if (maxVal <= 4) return 4;
    return Math.ceil(maxVal * 1.15);
  }, [points, showUsuarios, showReclutadores, showTotal]);

  const yTicks = useMemo(() => {
    const step = Math.max(1, Math.ceil(yMax / 4));
    const ticks: number[] = [];
    for (let v = 0; v <= yMax; v += step) {
      ticks.push(v);
    }
    if (ticks[ticks.length - 1] < yMax) {
      ticks.push(ticks[ticks.length - 1] + step);
    }
    return ticks;
  }, [yMax]);

  const effectiveYMax = yTicks[yTicks.length - 1] || 4;
  const plotWidth = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
  const plotHeight = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;

  const getX = (index: number): number => {
    if (points.length <= 1) return PAD_LEFT + plotWidth / 2;
    return PAD_LEFT + (index / (points.length - 1)) * plotWidth;
  };

  const getY = (value: number): number => {
    const ratio = effectiveYMax > 0 ? value / effectiveYMax : 0;
    return PAD_TOP + plotHeight - ratio * plotHeight;
  };

  const buildPolyline = (getter: (pt: (typeof points)[number]) => number): string =>
    points.map((pt, idx) => `${getX(idx).toFixed(1)},${getY(getter(pt)).toFixed(1)}`).join(' ');

  const buildAreaPath = (getter: (pt: (typeof points)[number]) => number): string => {
    if (points.length === 0) return '';
    const baselineY = (PAD_TOP + plotHeight).toFixed(1);
    if (points.length === 1) {
      const cx = getX(0);
      const cy = getY(getter(points[0])).toFixed(1);
      return `M ${(cx - 18).toFixed(1)} ${baselineY} L ${(cx - 18).toFixed(1)} ${cy} L ${(cx + 18).toFixed(1)} ${cy} L ${(cx + 18).toFixed(1)} ${baselineY} Z`;
    }
    const lineSegment = points
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(idx).toFixed(1)} ${getY(getter(pt)).toFixed(1)}`)
      .join(' ');
    return `${lineSegment} L ${getX(points.length - 1).toFixed(1)} ${baselineY} L ${getX(0).toFixed(1)} ${baselineY} Z`;
  };

  // Espaciado automático de etiquetas en Eje X para evitar solapamiento
  const xLabelStride = useMemo(() => {
    if (points.length <= 10) return 1;
    return Math.ceil(points.length / 10);
  }, [points.length]);

  const activeGranularityMeta =
    GRANULARITY_OPTIONS.find(opt => opt.id === granularity) || GRANULARITY_OPTIONS[0];

  const hoveredPoint =
    hoveredIndex !== null && hoveredIndex >= 0 && hoveredIndex < points.length
      ? points[hoveredIndex]
      : null;

  const handleExportCsv = () => {
    if (points.length === 0) return;
    const csv = buildFirstEntriesCsv(points, granularity);
    const today = new Date().toISOString().slice(0, 10);
    downloadCsvFile(csv, `primeros_ingresos_${granularity}_${today}.csv`);
  };

  const usuariosPct =
    dashboard.totalFirstEntries > 0
      ? Math.round((dashboard.totalUsuarios / dashboard.totalFirstEntries) * 100)
      : 0;
  const reclutadoresPct =
    dashboard.totalFirstEntries > 0
      ? Math.round((dashboard.totalReclutadores / dashboard.totalFirstEntries) * 100)
      : 0;

  return (
    <section
      aria-label="Informe Dashboard de Primeros Ingresos"
      className="bg-white border border-republicano-border rounded-3xl p-5 sm:p-6 shadow-sm space-y-5"
    >
      {/* Encabezado y controles del Dashboard */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-republicano-navy to-republicano-blue text-white flex items-center justify-center shrink-0 shadow-xs">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-black font-display text-republicano-navy tracking-tight leading-tight">
                Dashboard de Primeros Ingresos (Usuario y Reclutador)
              </h2>
              {dashboard.firstRecordedDay && dashboard.lastRecordedDay && (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200">
                  <Calendar className="w-3 h-3 text-republicano-blue" />
                  {formatDayKeyDisplay(dashboard.firstRecordedDay)} —{' '}
                  {formatDayKeyDisplay(dashboard.lastRecordedDay)}
                </span>
              )}
            </div>
            <p className="text-xs text-republicano-gray mt-0.5">
              Gráfica de líneas con la evolución cronológica de primeros ingresos únicos por fecha,
              agrupados por día, semana o mes.
            </p>
          </div>
        </div>

        {/* Selector Día / Semana / Mes + Exportar CSV */}
        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
          <div
            role="group"
            aria-label="Agrupación temporal"
            className="inline-flex rounded-xl border border-slate-200 bg-republicano-light p-1"
          >
            {GRANULARITY_OPTIONS.map(opt => {
              const active = granularity === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setGranularity(opt.id);
                    setHoveredIndex(null);
                  }}
                  aria-pressed={active}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold font-condensed uppercase tracking-wider transition-all cursor-pointer ${
                    active
                      ? 'bg-republicano-navy text-white shadow-xs'
                      : 'text-slate-600 hover:text-republicano-navy hover:bg-white/70'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={points.length === 0 || loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-600 text-emerald-800 hover:text-white text-xs font-bold font-condensed uppercase tracking-wider transition-colors disabled:opacity-40 cursor-pointer"
            title="Descargar informe agrupado en CSV para Excel"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* KPIs Resumen del Dashboard */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-republicano-light/70 border border-slate-200/80 p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-republicano-red/10 text-republicano-red flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="block text-[10px] font-bold font-condensed uppercase tracking-wider text-slate-500">
              Total 1° Ingresos
            </span>
            <span className="block text-2xl font-black font-display text-republicano-navy leading-tight">
              {dashboard.totalFirstEntries}
            </span>
          </div>
        </div>

        <div className="rounded-2xl bg-blue-50/70 border border-blue-200/80 p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-republicano-blue text-white flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="block text-[10px] font-bold font-condensed uppercase tracking-wider text-slate-500">
              Usuarios (1° Ingreso)
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-black font-display text-republicano-navy leading-tight">
                {dashboard.totalUsuarios}
              </span>
              <span className="text-[11px] font-mono font-bold text-republicano-blue">
                ({usuariosPct}%)
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-amber-50/70 border border-amber-200/80 p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
            <UserCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="block text-[10px] font-bold font-condensed uppercase tracking-wider text-slate-500">
              Reclutadores (1° Ingreso)
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-black font-display text-amber-800 leading-tight">
                {dashboard.totalReclutadores}
              </span>
              <span className="text-[11px] font-mono font-bold text-amber-700">
                ({reclutadoresPct}%)
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/80 p-3.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <Award className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="block text-[10px] font-bold font-condensed uppercase tracking-wider text-slate-500">
              Pico ({activeGranularityMeta.label})
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-black font-display text-emerald-800 leading-tight">
                {dashboard.peakPeriodCount}
              </span>
              <span
                className="text-[11px] font-medium text-emerald-700 truncate"
                title={dashboard.peakPeriodLabel}
              >
                {dashboard.peakPeriodLabel}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Leyenda interactiva de series */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setShowUsuarios(prev => !prev)}
            aria-pressed={showUsuarios}
            className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border font-bold font-condensed uppercase tracking-wider text-[11px] transition-all cursor-pointer ${
              showUsuarios
                ? 'bg-blue-50 text-republicano-navy border-republicano-blue/40'
                : 'bg-slate-50 text-slate-400 border-slate-200 line-through'
            }`}
          >
            <span className="w-3 h-1 rounded-full bg-republicano-blue inline-block" />
            <span>Usuarios</span>
          </button>

          <button
            type="button"
            onClick={() => setShowReclutadores(prev => !prev)}
            aria-pressed={showReclutadores}
            className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border font-bold font-condensed uppercase tracking-wider text-[11px] transition-all cursor-pointer ${
              showReclutadores
                ? 'bg-amber-50 text-amber-900 border-amber-400/60'
                : 'bg-slate-50 text-slate-400 border-slate-200 line-through'
            }`}
          >
            <span className="w-3 h-1 rounded-full bg-amber-600 inline-block" />
            <span>Reclutadores</span>
          </button>

          <button
            type="button"
            onClick={() => setShowTotal(prev => !prev)}
            aria-pressed={showTotal}
            className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border font-bold font-condensed uppercase tracking-wider text-[11px] transition-all cursor-pointer ${
              showTotal
                ? 'bg-red-50 text-republicano-red border-republicano-red/40'
                : 'bg-slate-50 text-slate-400 border-slate-200 line-through'
            }`}
          >
            <span className="w-3 h-0.5 border-t-2 border-dashed border-republicano-red inline-block" />
            <span>Total combinado</span>
          </button>
        </div>

        {/* Barra de lectura del punto seleccionado/hover */}
        <div className="text-xs font-medium text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 min-h-[30px] flex flex-wrap items-center gap-3">
          {hoveredPoint ? (
            <>
              <span className="font-bold text-republicano-navy">{hoveredPoint.fullLabel}</span>
              <span className="text-republicano-blue font-mono font-bold">
                Usuarios: {hoveredPoint.usuarios}
              </span>
              <span className="text-amber-700 font-mono font-bold">
                Reclutadores: {hoveredPoint.reclutadores}
              </span>
              <span className="text-republicano-red font-mono font-bold">
                Total: {hoveredPoint.total}
              </span>
              <span className="text-slate-500 font-mono">
                Acum.: {hoveredPoint.cumulativeTotal}
              </span>
            </>
          ) : (
            <span className="text-[11px] text-slate-400">
              Pasa el cursor sobre la gráfica para inspeccionar el detalle por fecha.
            </span>
          )}
        </div>
      </div>

      {/* Gráfica de Líneas SVG */}
      {loading ? (
        <div className="py-12 flex justify-center">
          <LoadingSpinner message="Construyendo serie temporal de primeros ingresos..." />
        </div>
      ) : points.length === 0 ? (
        <div className="py-10 px-4 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-500">
          Aún no existen primeros ingresos registrados para Usuarios o Reclutadores.
        </div>
      ) : (
        <div className="w-full overflow-x-auto">
          <div className="min-w-[580px]">
            <svg
              viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
              className="w-full h-auto select-none"
              role="img"
              aria-label={`Gráfica de líneas de primeros ingresos agrupados ${activeGranularityMeta.label}`}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              <defs>
                <linearGradient id="firstLoginUsuariosFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={SERIES_COLORS.usuarios} stopOpacity="0.22" />
                  <stop offset="100%" stopColor={SERIES_COLORS.usuarios} stopOpacity="0.01" />
                </linearGradient>
                <linearGradient id="firstLoginReclutadoresFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={SERIES_COLORS.reclutadores} stopOpacity="0.22" />
                  <stop offset="100%" stopColor={SERIES_COLORS.reclutadores} stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Cuadrícula horizontal y Eje Y */}
              {yTicks.map(tick => {
                const y = getY(tick);
                return (
                  <g key={`y-${tick}`}>
                    <line
                      x1={PAD_LEFT}
                      y1={y}
                      x2={CHART_WIDTH - PAD_RIGHT}
                      y2={y}
                      stroke={tick === 0 ? '#cbd5e1' : '#e2e8f0'}
                      strokeDasharray={tick === 0 ? undefined : '4 4'}
                      strokeWidth={1}
                    />
                    <text
                      x={PAD_LEFT - 10}
                      y={y + 4}
                      textAnchor="end"
                      fill="#64748b"
                      fontSize="11"
                      fontFamily="monospace"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* Título Eje Y */}
              <text
                x={14}
                y={PAD_TOP + plotHeight / 2}
                textAnchor="middle"
                fill="#475569"
                fontSize="10"
                fontWeight="700"
                transform={`rotate(-90 14 ${PAD_TOP + plotHeight / 2})`}
              >
                CANT. 1° INGRESOS
              </text>

              {/* Áreas bajo las curvas */}
              {showUsuarios && (
                <path d={buildAreaPath(pt => pt.usuarios)} fill="url(#firstLoginUsuariosFill)" />
              )}
              {showReclutadores && (
                <path
                  d={buildAreaPath(pt => pt.reclutadores)}
                  fill="url(#firstLoginReclutadoresFill)"
                />
              )}

              {/* Línea guía vertical en hover */}
              {hoveredIndex !== null && hoveredIndex < points.length && (
                <line
                  x1={getX(hoveredIndex)}
                  y1={PAD_TOP}
                  x2={getX(hoveredIndex)}
                  y2={PAD_TOP + plotHeight}
                  stroke="#94a3b8"
                  strokeDasharray="3 3"
                  strokeWidth={1.25}
                />
              )}

              {/* Líneas principales */}
              {showTotal && points.length > 1 && (
                <polyline
                  fill="none"
                  stroke={SERIES_COLORS.total}
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={buildPolyline(pt => pt.total)}
                />
              )}
              {showUsuarios && points.length > 1 && (
                <polyline
                  fill="none"
                  stroke={SERIES_COLORS.usuarios}
                  strokeWidth={2.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={buildPolyline(pt => pt.usuarios)}
                />
              )}
              {showReclutadores && points.length > 1 && (
                <polyline
                  fill="none"
                  stroke={SERIES_COLORS.reclutadores}
                  strokeWidth={2.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={buildPolyline(pt => pt.reclutadores)}
                />
              )}

              {/* Nodos interactivos y etiquetas del Eje X */}
              {points.map((pt, idx) => {
                const cx = getX(idx);
                const isHovered = hoveredIndex === idx;
                const shouldShowLabel =
                  idx === 0 || idx === points.length - 1 || idx % xLabelStride === 0;
                const bandWidth =
                  points.length > 1 ? plotWidth / (points.length - 1) : plotWidth;

                return (
                  <g key={pt.bucketKey}>
                    {/* Zona interactiva amplia por columna */}
                    <rect
                      x={Math.max(PAD_LEFT, cx - bandWidth / 2)}
                      y={PAD_TOP}
                      width={Math.max(16, bandWidth)}
                      height={plotHeight + 24}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIndex(idx)}
                      onClick={() => setHoveredIndex(idx)}
                    />

                    {/* Puntos por serie */}
                    {showTotal && (pt.total > 0 || isHovered || points.length <= 15) && (
                      <circle
                        cx={cx}
                        cy={getY(pt.total)}
                        r={isHovered ? 5 : 3}
                        fill="#ffffff"
                        stroke={SERIES_COLORS.total}
                        strokeWidth={2}
                      />
                    )}
                    {showUsuarios && (pt.usuarios > 0 || isHovered || points.length <= 15) && (
                      <circle
                        cx={cx}
                        cy={getY(pt.usuarios)}
                        r={isHovered ? 5.5 : 3.5}
                        fill={SERIES_COLORS.usuarios}
                        stroke="#ffffff"
                        strokeWidth={1.5}
                      />
                    )}
                    {showReclutadores &&
                      (pt.reclutadores > 0 || isHovered || points.length <= 15) && (
                        <circle
                          cx={cx}
                          cy={getY(pt.reclutadores)}
                          r={isHovered ? 5.5 : 3.5}
                          fill={SERIES_COLORS.reclutadores}
                          stroke="#ffffff"
                          strokeWidth={1.5}
                        />
                      )}

                    {/* Etiqueta Eje X */}
                    {shouldShowLabel && (
                      <text
                        x={cx}
                        y={PAD_TOP + plotHeight + 18}
                        textAnchor="middle"
                        fill={isHovered ? '#1a1449' : '#64748b'}
                        fontWeight={isHovered ? '700' : '500'}
                        fontSize="10.5"
                        fontFamily="monospace"
                      >
                        {pt.label}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Título Eje X */}
              <text
                x={PAD_LEFT + plotWidth / 2}
                y={CHART_HEIGHT - 6}
                textAnchor="middle"
                fill="#475569"
                fontSize="10"
                fontWeight="700"
              >
                {activeGranularityMeta.axisLabel.toUpperCase()}
              </text>
            </svg>
          </div>
        </div>
      )}

      {/* Desplegable de Tabla de Fechas y Detalle de Primer Ingreso */}
      {!loading && points.length > 0 && (
        <div className="pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setShowDetailTable(prev => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-bold font-condensed uppercase tracking-wider text-republicano-blue hover:text-republicano-navy cursor-pointer"
          >
            {showDetailTable ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
            <span>
              {showDetailTable
                ? 'Ocultar tabla de fechas y detalle'
                : `Ver tabla de fechas (${points.length} períodos) y detalle de primeros ingresos (${records.length})`}
            </span>
          </button>

          {showDetailTable && (
            <div className="mt-4 space-y-3">
              <div className="inline-flex rounded-xl border border-slate-200 bg-republicano-light p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setDetailTab('periods')}
                  className={`px-3 py-1.5 rounded-lg font-bold font-condensed uppercase tracking-wider cursor-pointer ${
                    detailTab === 'periods'
                      ? 'bg-republicano-navy text-white'
                      : 'text-slate-600 hover:text-republicano-navy'
                  }`}
                >
                  Agrupado {activeGranularityMeta.label} ({points.length})
                </button>
                <button
                  type="button"
                  onClick={() => setDetailTab('records')}
                  className={`px-3 py-1.5 rounded-lg font-bold font-condensed uppercase tracking-wider cursor-pointer ${
                    detailTab === 'records'
                      ? 'bg-republicano-navy text-white'
                      : 'text-slate-600 hover:text-republicano-navy'
                  }`}
                >
                  Registro por Día ({records.length})
                </button>
              </div>

              {detailTab === 'periods' ? (
                <div className="border border-slate-200 rounded-2xl overflow-hidden max-h-64 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-republicano-light sticky top-0 border-b border-slate-200 text-[11px] font-bold font-condensed uppercase tracking-wider text-republicano-navy">
                      <tr>
                        <th className="px-4 py-2.5">{activeGranularityMeta.axisLabel}</th>
                        <th className="px-4 py-2.5 text-center">Usuarios</th>
                        <th className="px-4 py-2.5 text-center">Reclutadores</th>
                        <th className="px-4 py-2.5 text-center">Total Período</th>
                        <th className="px-4 py-2.5 text-center">Acumulado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {[...points].reverse().map(pt => (
                        <tr key={pt.bucketKey} className="hover:bg-slate-50">
                          <td className="px-4 py-2 font-mono font-semibold text-slate-800">
                            {pt.fullLabel}
                          </td>
                          <td className="px-4 py-2 text-center font-mono font-bold text-republicano-blue">
                            {pt.usuarios}
                          </td>
                          <td className="px-4 py-2 text-center font-mono font-bold text-amber-700">
                            {pt.reclutadores}
                          </td>
                          <td className="px-4 py-2 text-center font-mono font-bold text-republicano-red">
                            {pt.total}
                          </td>
                          <td className="px-4 py-2 text-center font-mono text-slate-600">
                            {pt.cumulativeTotal}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="border border-slate-200 rounded-2xl overflow-hidden max-h-64 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-republicano-light sticky top-0 border-b border-slate-200 text-[11px] font-bold font-condensed uppercase tracking-wider text-republicano-navy">
                      <tr>
                        <th className="px-4 py-2.5">Fecha 1° Ingreso (Día)</th>
                        <th className="px-4 py-2.5">RUT</th>
                        <th className="px-4 py-2.5">Nombre Completo</th>
                        <th className="px-4 py-2.5 text-center">Tipo</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {[...records].reverse().map(rec => (
                        <tr key={rec.rut} className="hover:bg-slate-50">
                          <td className="px-4 py-2 font-mono font-semibold text-slate-800 whitespace-nowrap">
                            {formatDayKeyDisplay(rec.firstEntryDayKey)}
                          </td>
                          <td className="px-4 py-2 font-mono text-slate-700 whitespace-nowrap">
                            {rec.rut}
                          </td>
                          <td className="px-4 py-2 font-semibold text-slate-900">
                            {rec.fullName}
                          </td>
                          <td className="px-4 py-2 text-center whitespace-nowrap">
                            <Badge
                              variant={rec.role === 'Reclutador' ? 'amber' : 'blue'}
                              size="sm"
                            >
                              {rec.role}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
