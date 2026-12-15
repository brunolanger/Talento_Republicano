import type {
  CandidateClickLogEntry,
  UserLoginLogEntry,
  AccountCreatorInfo,
  CandidateClickSummary,
  RecruiterClickBreakdown,
  OverallClickMetrics,
} from '../types/tracking.types';

/**
 * Marcador reservado en la columna reclutador_rol para registrar ingresos de usuario
 * cuando la tabla dedicada usuarios_ingresos_log aún no ha sido aprovisionada en Supabase.
 */
export const USER_LOGIN_MARKER_ROLE = 'USER_LOGIN';

/**
 * Marcador reservado en la columna reclutador_rol para registrar el administrador
 * que creó una cuenta de usuario desde el panel de Administración.
 */
export const ACCOUNT_CREATED_MARKER_ROLE = 'ACCOUNT_CREATED';

/**
 * Determina si un registro proveniente de candidatos_clics_log corresponde
 * a un evento de ingreso del propio usuario a la plataforma.
 */
export function isUserLoginAuditEntry(log: CandidateClickLogEntry | null | undefined): boolean {
  if (!log) return false;
  return (log.reclutador_rol || '').trim().toUpperCase() === USER_LOGIN_MARKER_ROLE;
}

/**
 * Determina si un registro proveniente de candidatos_clics_log corresponde
 * a un evento de creación de cuenta por parte de un administrador.
 */
export function isAccountCreationAuditEntry(log: CandidateClickLogEntry | null | undefined): boolean {
  if (!log) return false;
  return (log.reclutador_rol || '').trim().toUpperCase() === ACCOUNT_CREATED_MARKER_ROLE;
}

/**
 * Normaliza un RUT a clave de agrupación consistente (mayúsculas, sin espacios).
 */
function normalizeRutKey(rawRut?: string | null): string {
  return (rawRut || '').trim().toUpperCase();
}

/**
 * Obtiene la marca de tiempo numérica segura para ordenamiento cronológico.
 */
function toSafeTimestamp(dateStr?: string | null): number {
  if (!dateStr) return 0;
  const time = new Date(dateStr).getTime();
  return Number.isNaN(time) ? 0 : time;
}

/**
 * Enriquece la información del administrador creador con su nombre completo si existe en candidatesMap.
 */
function enrichCreatorInfo(
  creator: AccountCreatorInfo | null | undefined,
  candidatesMap?: Map<string, string>
): AccountCreatorInfo | null {
  if (!creator) return null;

  const creatorRutKey = normalizeRutKey(creator.adminRut);
  const resolvedFullName =
    creator.adminFullName ||
    (creatorRutKey && candidatesMap ? candidatesMap.get(creatorRutKey) : undefined) ||
    undefined;

  return {
    ...creator,
    adminRut: creatorRutKey || creator.adminRut || '',
    adminUsername: (creator.adminUsername || 'Administrador').trim(),
    adminFullName: resolvedFullName,
    adminEmail: (creator.adminEmail || '').trim(),
  };
}

/**
 * Agrupa y consolida los logs de clics de reclutadores, logs de ingresos
 * del propio usuario y metadatos del administrador creador de cuenta por RUT.
 */
export function aggregateClickLogs(
  logs: CandidateClickLogEntry[] | null | undefined,
  candidatesMap?: Map<string, string>,
  loginLogs?: UserLoginLogEntry[] | null,
  creatorsMap?: Map<string, AccountCreatorInfo>
): CandidateClickSummary[] {
  const clickGroupMap = new Map<string, CandidateClickLogEntry[]>();
  const loginGroupMap = new Map<string, UserLoginLogEntry[]>();
  const auditCreatorMap = new Map<string, AccountCreatorInfo>();
  const fallbackNamesMap = new Map<string, string>();
  const seenLoginKeys = new Set<string>();

  const registerLoginEntry = (entry: UserLoginLogEntry) => {
    const rutKey = normalizeRutKey(entry.usuario_rut);
    if (!rutKey) return;

    const dedupeKey = entry.id
      ? `id:${entry.id}`
      : `rut:${rutKey}|at:${entry.created_at || ''}`;
    if (seenLoginKeys.has(dedupeKey)) return;
    seenLoginKeys.add(dedupeKey);

    if (!loginGroupMap.has(rutKey)) {
      loginGroupMap.set(rutKey, []);
    }
    loginGroupMap.get(rutKey)!.push({ ...entry, usuario_rut: rutKey });

    if (entry.usuario_username && !fallbackNamesMap.has(rutKey)) {
      fallbackNamesMap.set(rutKey, entry.usuario_username);
    }
  };

  if (Array.isArray(logs)) {
    logs.forEach(log => {
      if (!log) return;
      const rutKey = normalizeRutKey(log.candidato_rut);
      if (!rutKey) return;

      if (isUserLoginAuditEntry(log)) {
        registerLoginEntry({
          id: log.id,
          usuario_id: log.reclutador_id,
          usuario_rut: rutKey,
          usuario_username: log.candidato_nombre || log.reclutador_username,
          usuario_email: log.reclutador_email,
          usuario_rol: 'Usuario',
          created_at: log.created_at,
        });
        return;
      }

      if (isAccountCreationAuditEntry(log)) {
        const existingCreator = auditCreatorMap.get(rutKey);
        if (
          !existingCreator ||
          toSafeTimestamp(log.created_at) >= toSafeTimestamp(existingCreator.createdAt)
        ) {
          auditCreatorMap.set(rutKey, {
            adminId: log.reclutador_id,
            adminRut: normalizeRutKey(log.reclutador_rut),
            adminUsername: log.reclutador_username || 'Administrador',
            adminEmail: log.reclutador_email || '',
            createdAt: log.created_at,
          });
        }

        if (log.candidato_nombre && !fallbackNamesMap.has(rutKey)) {
          fallbackNamesMap.set(rutKey, log.candidato_nombre);
        }
        return;
      }

      if (!clickGroupMap.has(rutKey)) {
        clickGroupMap.set(rutKey, []);
      }
      clickGroupMap.get(rutKey)!.push({ ...log, candidato_rut: rutKey });

      if (log.candidato_nombre && !fallbackNamesMap.has(rutKey)) {
        fallbackNamesMap.set(rutKey, log.candidato_nombre);
      }
    });
  }

  if (Array.isArray(loginLogs)) {
    loginLogs.forEach(entry => {
      if (!entry) return;
      registerLoginEntry(entry);
    });
  }

  const allRuts = new Set<string>([
    ...clickGroupMap.keys(),
    ...loginGroupMap.keys(),
    ...auditCreatorMap.keys(),
  ]);

  if (allRuts.size === 0) {
    return [];
  }

  const summaries: CandidateClickSummary[] = [];

  allRuts.forEach(rut => {
    const candidateLogs = [...(clickGroupMap.get(rut) || [])].sort(
      (a, b) => toSafeTimestamp(b.created_at) - toSafeTimestamp(a.created_at)
    );
    const userLogins = [...(loginGroupMap.get(rut) || [])].sort(
      (a, b) => toSafeTimestamp(b.created_at) - toSafeTimestamp(a.created_at)
    );

    const latestClickLog = candidateLogs[0] || null;
    const oldestClickLog = candidateLogs[candidateLogs.length - 1] || null;
    const latestLoginLog = userLogins[0] || null;

    const nombreCompleto =
      (candidatesMap && candidatesMap.get(rut)) ||
      latestClickLog?.candidato_nombre ||
      fallbackNamesMap.get(rut) ||
      'Postulante';

    // Resolver administrador creador: prioridad al log de auditoría ACCOUNT_CREATED,
    // con fallback a los campos created_by_* del perfil en perfiles_usuarios.
    const rawCreator =
      auditCreatorMap.get(rut) ||
      (creatorsMap ? creatorsMap.get(rut) : null) ||
      null;
    const createdByAdmin = enrichCreatorInfo(rawCreator, candidatesMap);

    // Desglose por Reclutador
    const recruiterBreakdownMap = new Map<string, RecruiterClickBreakdown>();

    candidateLogs.forEach(entry => {
      const key = entry.reclutador_rut || entry.reclutador_username || 'Reclutador';
      if (!recruiterBreakdownMap.has(key)) {
        recruiterBreakdownMap.set(key, {
          reclutadorUsername: entry.reclutador_username || 'Reclutador',
          reclutadorRut: entry.reclutador_rut || '',
          reclutadorEmail: entry.reclutador_email || '',
          reclutadorRol: entry.reclutador_rol || 'Reclutador',
          count: 0,
          lastClick: entry.created_at,
        });
      }
      const item = recruiterBreakdownMap.get(key)!;
      item.count += 1;
      if (toSafeTimestamp(entry.created_at) > toSafeTimestamp(item.lastClick)) {
        item.lastClick = entry.created_at;
      }
    });

    const clicksByRecruiter = Array.from(recruiterBreakdownMap.values()).sort(
      (a, b) => b.count - a.count
    );

    summaries.push({
      rut,
      nombreCompleto,
      totalClicks: candidateLogs.length,
      ultimaFechaClick: latestClickLog?.created_at || '',
      primerClick: oldestClickLog?.created_at || '',
      uniqueRecruitersCount: clicksByRecruiter.length,
      clicksByRecruiter,
      logs: candidateLogs,
      totalUserLogins: userLogins.length,
      ultimaFechaIngreso: latestLoginLog?.created_at || '',
      loginLogs: userLogins,
      createdByAdmin,
    });
  });

  return summaries.sort((a, b) => {
    if (b.totalClicks !== a.totalClicks) {
      return b.totalClicks - a.totalClicks;
    }
    if (b.totalUserLogins !== a.totalUserLogins) {
      return b.totalUserLogins - a.totalUserLogins;
    }
    const latestActivityA = Math.max(
      toSafeTimestamp(a.ultimaFechaClick),
      toSafeTimestamp(a.ultimaFechaIngreso),
      toSafeTimestamp(a.createdByAdmin?.createdAt)
    );
    const latestActivityB = Math.max(
      toSafeTimestamp(b.ultimaFechaClick),
      toSafeTimestamp(b.ultimaFechaIngreso),
      toSafeTimestamp(b.createdByAdmin?.createdAt)
    );
    return latestActivityB - latestActivityA;
  });
}

/**
 * Calcula métricas estadísticas globales a partir de los resúmenes consolidados
 */
export function calculateOverallClickMetrics(
  summaries: CandidateClickSummary[] | null | undefined
): OverallClickMetrics {
  if (!summaries || !Array.isArray(summaries) || summaries.length === 0) {
    return {
      totalClicks: 0,
      totalCandidatesViewed: 0,
      totalActiveRecruiters: 0,
      avgClicksPerCandidate: 0,
      totalUserLogins: 0,
    };
  }

  let totalClicks = 0;
  let totalCandidatesViewed = 0;
  let totalUserLogins = 0;
  const allRecruitersSet = new Set<string>();

  summaries.forEach(s => {
    const clicks = s.totalClicks || 0;
    totalClicks += clicks;
    if (clicks > 0) {
      totalCandidatesViewed += 1;
    }
    totalUserLogins += s.totalUserLogins || 0;
    if (Array.isArray(s.clicksByRecruiter)) {
      s.clicksByRecruiter.forEach(r => {
        allRecruitersSet.add(r.reclutadorRut || r.reclutadorUsername);
      });
    }
  });

  const avgClicksPerCandidate =
    totalCandidatesViewed > 0
      ? Math.round((totalClicks / totalCandidatesViewed) * 10) / 10
      : 0;

  return {
    totalClicks,
    totalCandidatesViewed,
    totalActiveRecruiters: allRecruitersSet.size,
    avgClicksPerCandidate,
    totalUserLogins,
  };
}
