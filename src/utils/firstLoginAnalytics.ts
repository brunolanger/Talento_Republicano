import type { CompleteCandidateProfile, Postitulo, ExperienciaLaboral } from '../types/curriculum.types';
import type { CandidateClickLogEntry, UserLoginLogEntry } from '../types/tracking.types';

export type TimeGranularity = 'day' | 'week' | 'month';
export type FirstEntryRole = 'Usuario' | 'Reclutador';
export type FirstEntrySource = 'login_log' | 'recruiter_activity' | 'terms_acceptance';

export interface UserFirstEntryRecord {
  rut: string;
  fullName: string;
  role: FirstEntryRole;
  firstEntryIso: string;
  firstEntryDayKey: string; // YYYY-MM-DD (fecha calendario local)
  firstEntryTimestamp: number;
  source: FirstEntrySource;
}

export interface FirstEntryTimeSeriesPoint {
  bucketKey: string; // YYYY-MM-DD (day/week-monday) o YYYY-MM (month)
  label: string; // Etiqueta compacta para Eje X
  fullLabel: string; // Etiqueta detallada para tooltip y tabla
  usuarios: number;
  reclutadores: number;
  total: number;
  cumulativeTotal: number;
}

export interface FirstEntryDashboardSummary {
  granularity: TimeGranularity;
  totalFirstEntries: number;
  totalUsuarios: number;
  totalReclutadores: number;
  peakPeriodLabel: string;
  peakPeriodCount: number;
  firstRecordedDay: string | null;
  lastRecordedDay: string | null;
  points: readonly FirstEntryTimeSeriesPoint[];
  records: readonly UserFirstEntryRecord[];
}

const MONTH_SHORT_ES = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic',
] as const;

const MONTH_LONG_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
] as const;

const USER_LOGIN_MARKER = 'USER_LOGIN';
const ACCOUNT_CREATED_MARKER = 'ACCOUNT_CREATED';
const MAX_CONTINUOUS_DAYS_GAP = 120;

function normalizeRutKey(rawRut?: string | null): string {
  return (rawRut || '').trim().toUpperCase();
}

function normalizeTrackableRole(rawRol?: string | null): FirstEntryRole | null {
  const normalized = (rawRol || '').trim().toLowerCase();
  if (normalized === 'reclutador') return 'Reclutador';
  if (normalized === 'usuario' || normalized === '') return 'Usuario';
  return null; // Excluye 'Administrador' y marcadores técnicos
}

function parseValidDate(dateStr?: string | null): Date | null {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const d = new Date(dateStr);
  return Number.isNaN(d.getTime()) ? null : d;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Convierte un objeto Date a clave calendario local YYYY-MM-DD.
 */
export function toLocalDayKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function parseDayKeyToLocalDate(dayKey: string): Date {
  const [y, m, d] = dayKey.split('-').map(v => Number.parseInt(v, 10));
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

/**
 * Formatea una clave YYYY-MM-DD como DD/MM/YYYY.
 */
export function formatDayKeyDisplay(dayKey: string): string {
  const [y, m, d] = dayKey.split('-');
  if (!y || !m || !d) return dayKey;
  return `${d}/${m}/${y}`;
}

/**
 * Obtiene el lunes calendario correspondiente a la semana de una fecha local.
 */
export function getWeekStartDayKey(dayKey: string): string {
  const date = parseDayKeyToLocalDate(dayKey);
  const dayOfWeek = date.getDay(); // 0=Dom, 1=Lun, ..., 6=Sab
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  date.setDate(date.getDate() + diffToMonday);
  return toLocalDayKey(date);
}

function addDaysToDayKey(dayKey: string, days: number): string {
  const date = parseDayKeyToLocalDate(dayKey);
  date.setDate(date.getDate() + days);
  return toLocalDayKey(date);
}

function getMonthKey(dayKey: string): string {
  return dayKey.slice(0, 7); // YYYY-MM
}

function addMonthsToMonthKey(monthKey: string, months: number): string {
  const [y, m] = monthKey.split('-').map(v => Number.parseInt(v, 10));
  const date = new Date(y, (m || 1) - 1 + months, 1, 12, 0, 0, 0);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
}

function formatBucketLabels(
  bucketKey: string,
  granularity: TimeGranularity
): { label: string; fullLabel: string } {
  if (granularity === 'day') {
    const [y, m, d] = bucketKey.split('-');
    return {
      label: `${d}/${m}`,
      fullLabel: `${d}/${m}/${y}`,
    };
  }

  if (granularity === 'week') {
    const weekEndKey = addDaysToDayKey(bucketKey, 6);
    const [sy, sm, sd] = bucketKey.split('-');
    const [ey, em, ed] = weekEndKey.split('-');
    return {
      label: `Sem ${sd}/${sm}`,
      fullLabel: `Semana ${sd}/${sm}/${sy} – ${ed}/${em}/${ey}`,
    };
  }

  // month (YYYY-MM)
  const [y, mStr] = bucketKey.split('-');
  const monthIndex = Math.max(0, Math.min(11, (Number.parseInt(mStr, 10) || 1) - 1));
  return {
    label: `${MONTH_SHORT_ES[monthIndex]} ${y.slice(-2)}`,
    fullLabel: `${MONTH_LONG_ES[monthIndex]} ${y}`,
  };
}

/**
 * Extrae el registro de PRIMER INGRESO único por RUT para Usuarios y Reclutadores.
 * Combina en orden de prioridad cronológica (siempre la fecha más antigua registrada):
 * 1. Logs explícitos de ingreso (`usuarios_ingresos_log` y `USER_LOGIN` en `candidatos_clics_log`).
 * 2. Actividad autenticada de reclutadores en `candidatos_clics_log`.
 * 3. Aceptación de términos en primer ingreso (`acepta === true` con fecha de actualización/ficha).
 */
export function extractUserFirstEntries(
  candidates: readonly CompleteCandidateProfile[] | null | undefined,
  clickLogs: readonly CandidateClickLogEntry[] | null | undefined,
  loginLogs: readonly UserLoginLogEntry[] | null | undefined
): UserFirstEntryRecord[] {
  const profileByRut = new Map<string, { fullName: string; role: FirstEntryRole | null }>();
  const earliestByRut = new Map<
    string,
    {
      timestamp: number;
      iso: string;
      source: FirstEntrySource;
      fallbackRole: FirstEntryRole | null;
      fallbackName: string;
    }
  >();

  const registerEvidence = (
    rawRut: string | null | undefined,
    rawDate: string | null | undefined,
    source: FirstEntrySource,
    fallbackRole: FirstEntryRole | null,
    fallbackName: string
  ) => {
    const rutKey = normalizeRutKey(rawRut);
    if (!rutKey) return;
    const parsed = parseValidDate(rawDate);
    if (!parsed) return;

    const ts = parsed.getTime();
    const current = earliestByRut.get(rutKey);
    if (!current || ts < current.timestamp) {
      earliestByRut.set(rutKey, {
        timestamp: ts,
        iso: parsed.toISOString(),
        source,
        fallbackRole: current?.fallbackRole ?? fallbackRole,
        fallbackName: fallbackName || current?.fallbackName || rutKey,
      });
    }
  };

  // 1. Indexar perfiles reales (autoridad de rol y nombre completo) y evidencia de aceptación de términos
  if (Array.isArray(candidates)) {
    for (const c of candidates) {
      if (!c) continue;
      const dp = c.datosPersonales;
      const rutKey = normalizeRutKey(dp?.rut || c.user_rut);
      if (!rutKey) continue;

      const role = normalizeTrackableRole(c.rol);
      const fullName = dp
        ? `${dp.nombres || ''} ${dp.apellido_paterno || ''} ${dp.apellido_materno || ''}`.trim() ||
          c.username ||
          rutKey
        : c.username || rutKey;

      profileByRut.set(rutKey, { fullName, role });

      // Si aceptó términos en plataforma, registrar la evidencia más temprana de ingreso/actividad
      if (c.acepta) {
        const candidateDates: (string | undefined)[] = [
          c.user_updated_at,
          dp?.updated_at,
          ...(Array.isArray(c.postitulos)
            ? c.postitulos.map((p: Postitulo) => p?.created_at)
            : []),
          ...(Array.isArray(c.experiencias)
            ? c.experiencias.map((e: ExperienciaLaboral) => e?.created_at)
            : []),
        ];

        for (const dt of candidateDates) {
          if (dt) {
            registerEvidence(rutKey, dt, 'terms_acceptance', role, fullName);
          }
        }
      }
    }
  }

  // 2. Logs dedicados de ingresos (usuarios_ingresos_log)
  if (Array.isArray(loginLogs)) {
    for (const log of loginLogs) {
      if (!log) continue;
      registerEvidence(
        log.usuario_rut,
        log.created_at,
        'login_log',
        normalizeTrackableRole(log.usuario_rol),
        log.usuario_username || ''
      );
    }
  }

  // 3. Logs de candidatos_clics_log (USER_LOGIN + actividad autenticada de Reclutadores)
  if (Array.isArray(clickLogs)) {
    for (const log of clickLogs) {
      if (!log) continue;
      const marker = (log.reclutador_rol || '').trim().toUpperCase();

      if (marker === ACCOUNT_CREATED_MARKER) {
        continue;
      }

      if (marker === USER_LOGIN_MARKER) {
        registerEvidence(
          log.candidato_rut || log.reclutador_rut,
          log.created_at,
          'login_log',
          null,
          log.candidato_nombre || log.reclutador_username || ''
        );
        continue;
      }

      // Actividad de consulta de reclutador demuestra ingreso autenticado en esa fecha
      if (marker === 'RECLUTADOR' && log.reclutador_rut) {
        registerEvidence(
          log.reclutador_rut,
          log.created_at,
          'recruiter_activity',
          'Reclutador',
          log.reclutador_username || ''
        );
      }
    }
  }

  const records: UserFirstEntryRecord[] = [];
  for (const [rutKey, evidence] of earliestByRut.entries()) {
    const profile = profileByRut.get(rutKey);
    // Si el perfil existe en BD y es Administrador, queda fuera de Usuario/Reclutador
    const resolvedRole = profile ? profile.role : evidence.fallbackRole;
    if (!resolvedRole) continue;

    const firstDate = new Date(evidence.timestamp);
    records.push({
      rut: rutKey,
      fullName: profile?.fullName || evidence.fallbackName || rutKey,
      role: resolvedRole,
      firstEntryIso: evidence.iso,
      firstEntryDayKey: toLocalDayKey(firstDate),
      firstEntryTimestamp: evidence.timestamp,
      source: evidence.source,
    });
  }

  return records.sort((a, b) => a.firstEntryTimestamp - b.firstEntryTimestamp);
}

/**
 * Agrupa los registros únicos de primer ingreso por Día, Semana o Mes,
 * rellenando los períodos intermedios para conservar un eje temporal continuo.
 */
export function aggregateFirstEntriesByGranularity(
  records: readonly UserFirstEntryRecord[] | null | undefined,
  granularity: TimeGranularity
): FirstEntryTimeSeriesPoint[] {
  if (!Array.isArray(records) || records.length === 0) return [];

  const buckets = new Map<string, { usuarios: number; reclutadores: number }>();

  const toBucketKey = (dayKey: string): string => {
    if (granularity === 'week') return getWeekStartDayKey(dayKey);
    if (granularity === 'month') return getMonthKey(dayKey);
    return dayKey;
  };

  for (const rec of records) {
    if (!rec || !rec.firstEntryDayKey) continue;
    const key = toBucketKey(rec.firstEntryDayKey);
    if (!buckets.has(key)) {
      buckets.set(key, { usuarios: 0, reclutadores: 0 });
    }
    const bucket = buckets.get(key)!;
    if (rec.role === 'Reclutador') {
      bucket.reclutadores += 1;
    } else {
      bucket.usuarios += 1;
    }
  }

  const sortedKeys = Array.from(buckets.keys()).sort();
  if (sortedKeys.length === 0) return [];

  // Construir serie temporal continua entre primer y último período
  const continuousKeys: string[] = [];
  const firstKey = sortedKeys[0];
  const lastKey = sortedKeys[sortedKeys.length - 1];

  if (granularity === 'day') {
    const startDate = parseDayKeyToLocalDate(firstKey);
    const endDate = parseDayKeyToLocalDate(lastKey);
    const daySpan = Math.round((endDate.getTime() - startDate.getTime()) / 86_400_000);

    if (daySpan <= MAX_CONTINUOUS_DAYS_GAP) {
      for (let offset = 0; offset <= daySpan; offset += 1) {
        continuousKeys.push(addDaysToDayKey(firstKey, offset));
      }
    } else {
      continuousKeys.push(...sortedKeys);
    }
  } else if (granularity === 'week') {
    let cursor = firstKey;
    let guard = 0;
    while (cursor <= lastKey && guard < 150) {
      continuousKeys.push(cursor);
      cursor = addDaysToDayKey(cursor, 7);
      guard += 1;
    }
  } else {
    let cursor = firstKey;
    let guard = 0;
    while (cursor <= lastKey && guard < 120) {
      continuousKeys.push(cursor);
      cursor = addMonthsToMonthKey(cursor, 1);
      guard += 1;
    }
  }

  let runningCumulative = 0;
  return continuousKeys.map(bucketKey => {
    const counts = buckets.get(bucketKey) || { usuarios: 0, reclutadores: 0 };
    const total = counts.usuarios + counts.reclutadores;
    runningCumulative += total;
    const { label, fullLabel } = formatBucketLabels(bucketKey, granularity);

    return {
      bucketKey,
      label,
      fullLabel,
      usuarios: counts.usuarios,
      reclutadores: counts.reclutadores,
      total,
      cumulativeTotal: runningCumulative,
    };
  });
}

/**
 * Genera el modelo completo del Dashboard de Primeros Ingresos para la granularidad seleccionada.
 */
export function buildFirstLoginDashboardData(
  candidates: readonly CompleteCandidateProfile[] | null | undefined,
  clickLogs: readonly CandidateClickLogEntry[] | null | undefined,
  loginLogs: readonly UserLoginLogEntry[] | null | undefined,
  granularity: TimeGranularity
): FirstEntryDashboardSummary {
  const records = extractUserFirstEntries(candidates, clickLogs, loginLogs);
  const points = aggregateFirstEntriesByGranularity(records, granularity);

  const totalUsuarios = records.filter(r => r.role === 'Usuario').length;
  const totalReclutadores = records.filter(r => r.role === 'Reclutador').length;
  const totalFirstEntries = records.length;

  let peakPeriodLabel = 'Sin registros';
  let peakPeriodCount = 0;
  for (const pt of points) {
    if (pt.total > peakPeriodCount) {
      peakPeriodCount = pt.total;
      peakPeriodLabel = pt.fullLabel;
    }
  }

  return {
    granularity,
    totalFirstEntries,
    totalUsuarios,
    totalReclutadores,
    peakPeriodLabel,
    peakPeriodCount,
    firstRecordedDay: records.length > 0 ? records[0].firstEntryDayKey : null,
    lastRecordedDay: records.length > 0 ? records[records.length - 1].firstEntryDayKey : null,
    points: Object.freeze(points),
    records: Object.freeze(records),
  };
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const text = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n;]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/**
 * Serializa los datos agrupados del dashboard de primeros ingresos a CSV UTF-8 con BOM para Excel.
 */
export function buildFirstEntriesCsv(
  points: readonly FirstEntryTimeSeriesPoint[] | null | undefined,
  granularity: TimeGranularity
): string {
  const periodTitle =
    granularity === 'day' ? 'Fecha (Día)' : granularity === 'week' ? 'Semana' : 'Mes';

  const headers = [
    periodTitle,
    'Primeros Ingresos Usuarios',
    'Primeros Ingresos Reclutadores',
    'Total Período',
    'Total Acumulado',
  ];

  const rows = (Array.isArray(points) ? points : []).map(pt =>
    [
      escapeCsvCell(pt.fullLabel),
      escapeCsvCell(pt.usuarios),
      escapeCsvCell(pt.reclutadores),
      escapeCsvCell(pt.total),
      escapeCsvCell(pt.cumulativeTotal),
    ].join(',')
  );

  return '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}
