import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';
import { UserProfile } from '../types/auth.types';
import { CompleteCandidateProfile } from '../types/curriculum.types';
import {
  CandidateClickLogEntry,
  UserLoginLogEntry,
  AccountCreatorInfo,
  CandidateClickSummary,
  OverallClickMetrics,
} from '../types/tracking.types';
import { mockStore } from './mockDataStore';
import {
  aggregateClickLogs,
  calculateOverallClickMetrics,
  USER_LOGIN_MARKER_ROLE,
  ACCOUNT_CREATED_MARKER_ROLE,
} from '../utils/trackingCalculations';

const TRACKING_PAGE_SIZE = 1000;

export class CandidateTrackingService {
  /**
   * Obtiene todos los registros de una tabla de auditoría en Supabase usando paginación
   * para superar el límite por defecto de 1000 filas.
   */
  private static async fetchAllAuditRows<T>(tableName: string): Promise<{ rows: T[]; failed: boolean }> {
    const client = getSupabaseClient();
    if (!client) {
      return { rows: [], failed: true };
    }

    const allRows: T[] = [];
    let from = 0;

    while (true) {
      const { data, error } = await client
        .from(tableName)
        .select('*')
        .order('created_at', { ascending: false })
        .range(from, from + TRACKING_PAGE_SIZE - 1);

      if (error) {
        return { rows: allRows, failed: true };
      }

      if (!data || data.length === 0) {
        break;
      }

      allRows.push(...(data as T[]));

      if (data.length < TRACKING_PAGE_SIZE) {
        break;
      }

      from += TRACKING_PAGE_SIZE;
    }

    return { rows: allRows, failed: false };
  }

  /**
   * Registra un nuevo evento de clic / visualización de ficha de candidato por parte de un reclutador
   */
  static async logCandidateClick(
    candidate: CompleteCandidateProfile,
    recruiter: UserProfile | null
  ): Promise<void> {
    const dp = candidate.datosPersonales;
    const candidatoRut = dp?.rut || candidate.user_rut || '';
    if (!candidatoRut) return;

    const candidatoNombre = dp
      ? `${dp.nombres} ${dp.apellido_paterno} ${dp.apellido_materno || ''}`.trim()
      : candidate.username;

    const logEntry: CandidateClickLogEntry = {
      candidato_rut: candidatoRut,
      candidato_nombre: candidatoNombre,
      reclutador_id: recruiter?.id,
      reclutador_rut: recruiter?.rut || '',
      reclutador_username: recruiter?.username || 'Reclutador',
      reclutador_email: recruiter?.email || '',
      reclutador_rol: recruiter?.rol || 'Reclutador',
      created_at: new Date().toISOString(),
    };

    // 1. Guardar en Supabase si está disponible
    const client = getSupabaseClient();
    if (isSupabaseConfigured && client) {
      try {
        const { error } = await client.from('candidatos_clics_log').insert(logEntry);
        if (error) {
          console.warn('Error registrando log de clic en Supabase:', error.message);
        }
      } catch (err) {
        console.warn('Fallo de conexión al registrar log de clic en Supabase:', err);
      }
    }

    // 2. Guardar en MockStore (redundancia y soporte offline)
    try {
      mockStore.addClicLog(logEntry);
    } catch (e) {
      console.warn('Error guardando clic en LocalStorage:', e);
    }
  }

  /**
   * Registra un evento de ingreso (login) del propio usuario a la plataforma.
   * Intenta persistir primero en `usuarios_ingresos_log`; si la tabla aún no existe
   * en producción, persiste automáticamente en `candidatos_clics_log` marcado con
   * `reclutador_rol = 'USER_LOGIN'` para garantizar funcionamiento inmediato sin pérdida de datos.
   */
  static async logUserLogin(user: UserProfile | null): Promise<void> {
    const usuarioRut = (user?.rut || '').trim().toUpperCase();
    if (!user || !usuarioRut) return;

    const createdAt = new Date().toISOString();
    const loginEntry: UserLoginLogEntry = {
      usuario_id: user.id,
      usuario_rut: usuarioRut,
      usuario_username: user.username || '',
      usuario_email: user.email || '',
      usuario_rol: user.rol || 'Usuario',
      created_at: createdAt,
    };

    const client = getSupabaseClient();
    if (isSupabaseConfigured && client) {
      let persistedInDedicatedTable = false;

      try {
        const { error } = await client.from('usuarios_ingresos_log').insert(loginEntry);
        if (!error) {
          persistedInDedicatedTable = true;
        }
      } catch (err) {
        console.warn('Tabla usuarios_ingresos_log no disponible aún, usando respaldo en candidatos_clics_log:', err);
      }

      if (!persistedInDedicatedTable) {
        try {
          const fallbackLog: CandidateClickLogEntry = {
            candidato_rut: usuarioRut,
            candidato_nombre: user.username || '',
            reclutador_id: user.id,
            reclutador_rut: usuarioRut,
            reclutador_username: user.username || '',
            reclutador_email: user.email || '',
            reclutador_rol: USER_LOGIN_MARKER_ROLE,
            created_at: createdAt,
          };
          const { error: fallbackError } = await client
            .from('candidatos_clics_log')
            .insert(fallbackLog);

          if (fallbackError) {
            console.warn('Error registrando ingreso de usuario en Supabase:', fallbackError.message);
          }
        } catch (fallbackErr) {
          console.warn('Fallo de conexión al registrar ingreso de usuario en Supabase:', fallbackErr);
        }
      }
    }

    // Guardar también en MockStore para redundancia y modo offline
    try {
      mockStore.addUserLoginLog(loginEntry);
    } catch (e) {
      console.warn('Error guardando ingreso de usuario en LocalStorage:', e);
    }
  }

  /**
   * Registra en auditoría qué usuario administrador creó una nueva cuenta.
   * Persiste en `candidatos_clics_log` marcado con `reclutador_rol = 'ACCOUNT_CREATED'`
   * para asegurar disponibilidad inmediata sin alterar el conteo de clics ni de ingresos.
   */
  static async logAccountCreated(
    createdCandidate: CompleteCandidateProfile,
    creatorAdmin: UserProfile | null | undefined
  ): Promise<void> {
    if (!creatorAdmin) return;

    const dp = createdCandidate.datosPersonales;
    const candidatoRut = (dp?.rut || createdCandidate.user_rut || '').trim().toUpperCase();
    if (!candidatoRut) return;

    const candidatoNombre = dp
      ? `${dp.nombres} ${dp.apellido_paterno} ${dp.apellido_materno || ''}`.trim()
      : createdCandidate.username;

    const auditEntry: CandidateClickLogEntry = {
      candidato_rut: candidatoRut,
      candidato_nombre: candidatoNombre,
      reclutador_id: creatorAdmin.id,
      reclutador_rut: (creatorAdmin.rut || '').trim().toUpperCase(),
      reclutador_username: creatorAdmin.username || 'Administrador',
      reclutador_email: creatorAdmin.email || '',
      reclutador_rol: ACCOUNT_CREATED_MARKER_ROLE,
      created_at: new Date().toISOString(),
    };

    const client = getSupabaseClient();
    if (isSupabaseConfigured && client) {
      try {
        const { error } = await client.from('candidatos_clics_log').insert(auditEntry);
        if (error) {
          console.warn('Error registrando creador de cuenta en Supabase:', error.message);
        }
      } catch (err) {
        console.warn('Fallo de conexión al registrar creador de cuenta en Supabase:', err);
      }
    }

    try {
      mockStore.addClicLog(auditEntry);
    } catch (e) {
      console.warn('Error guardando creador de cuenta en LocalStorage:', e);
    }
  }

  /**
   * Obtiene todos los logs individuales de clics registrados
   */
  static async getAllLogs(): Promise<CandidateClickLogEntry[]> {
    const client = getSupabaseClient();
    if (isSupabaseConfigured && client) {
      try {
        const { rows, failed } = await this.fetchAllAuditRows<CandidateClickLogEntry>('candidatos_clics_log');
        if (!failed && rows.length > 0) {
          return rows;
        }
        if (!failed) {
          return [];
        }
      } catch (err) {
        console.warn('Error consultando candidatos_clics_log en Supabase:', err);
      }
    }

    return mockStore.getClicsLogs();
  }

  /**
   * Obtiene todos los logs individuales de ingresos de usuarios a la plataforma
   */
  static async getAllLoginLogs(): Promise<UserLoginLogEntry[]> {
    const client = getSupabaseClient();
    if (isSupabaseConfigured && client) {
      try {
        const { rows, failed } = await this.fetchAllAuditRows<UserLoginLogEntry>('usuarios_ingresos_log');
        if (!failed) {
          return rows;
        }
      } catch (err) {
        console.warn('Error consultando usuarios_ingresos_log en Supabase:', err);
      }
      // Si Supabase está activo pero la tabla dedicada no existe aún, los ingresos
      // se leen desde candidatos_clics_log (marcados con USER_LOGIN)
      return [];
    }

    return mockStore.getUserLoginLogs();
  }

  /**
   * Procesa los logs agrupándolos por RUT para alimentar la tabla de estadísticas:
   * [Rut, Nombre Completo, N° Veces Click por Reclutador, N° Ingresos Usuario, Fecha de Click, Ver Detalles]
   */
  static async getCandidateClickSummaries(
    candidatesMap?: Map<string, string>,
    creatorsMap?: Map<string, AccountCreatorInfo>
  ): Promise<CandidateClickSummary[]> {
    const [clickLogs, loginLogs] = await Promise.all([
      this.getAllLogs(),
      this.getAllLoginLogs(),
    ]);
    return aggregateClickLogs(clickLogs, candidatesMap, loginLogs, creatorsMap);
  }

  /**
   * Calcula estadísticas consolidadas de ingresos (conteo y última fecha) indexadas por RUT en mayúsculas.
   */
  static async getLoginStatsByRut(): Promise<Map<string, { loginCount: number; lastLoginAt: string | null }>> {
    const summaries = await this.getCandidateClickSummaries();
    const map = new Map<string, { loginCount: number; lastLoginAt: string | null }>();

    for (const summary of summaries) {
      const rutKey = (summary.rut || '').trim().toUpperCase();
      if (!rutKey) continue;
      map.set(rutKey, {
        loginCount: summary.totalUserLogins || 0,
        lastLoginAt: summary.ultimaFechaIngreso || null,
      });
    }

    return map;
  }

  /**
   * Calcula métricas globales de interacción
   */
  static calculateOverallMetrics(summaries: CandidateClickSummary[]): OverallClickMetrics {
    return calculateOverallClickMetrics(summaries);
  }
}
