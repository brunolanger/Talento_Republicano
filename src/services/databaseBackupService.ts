import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';
import { mockStore } from './mockDataStore';
import {
  isDatabaseBackupAdmin,
  PRIVILEGED_ADMIN_RUTS_DISPLAY,
  ProtectedUserCheckInput,
} from '../utils/userSecurity';
import {
  buildDatabaseBackupPayload,
  formatBackupFilename,
  serializeBackupToJson,
  DatabaseBackupPayload,
  DatabaseBackupTables,
} from '../utils/databaseBackup';

export interface DatabaseBackupResult {
  payload: DatabaseBackupPayload;
  jsonContent: string;
  filename: string;
}

interface FetchTableResult {
  rows: Record<string, unknown>[];
  errorMessage?: string;
}

const SUPABASE_PAGE_SIZE = 1000;

/**
 * Servicio dedicado a la extracción completa y generación del respaldo JSON
 * de la base de datos. Exclusivo para administradores autorizados (13961491-7 y 15486597-7).
 */
export class DatabaseBackupService {
  /**
   * Obtiene todas las filas de una tabla en Supabase paginando en bloques de 1000
   * para evitar truncamiento por el límite por defecto de PostgREST.
   */
  private static async fetchAllTableRows(
    tableName: keyof DatabaseBackupTables,
    orderBy?: string
  ): Promise<FetchTableResult> {
    const client = getSupabaseClient();
    if (!client) {
      return { rows: [], errorMessage: 'Cliente de Supabase no inicializado.' };
    }

    const allRows: Record<string, unknown>[] = [];
    let from = 0;

    while (true) {
      let query = client
        .from(tableName)
        .select('*')
        .range(from, from + SUPABASE_PAGE_SIZE - 1);

      if (orderBy) {
        query = query.order(orderBy, { ascending: false });
      }

      const { data, error } = await query;

      if (error) {
        return {
          rows: allRows,
          errorMessage: `Error consultando tabla '${tableName}': ${error.message}`,
        };
      }

      if (!data || data.length === 0) {
        break;
      }

      allRows.push(...(data as Record<string, unknown>[]));

      if (data.length < SUPABASE_PAGE_SIZE) {
        break;
      }

      from += SUPABASE_PAGE_SIZE;
    }

    return { rows: allRows };
  }

  /**
   * Genera un respaldo JSON completo de todas las tablas de la base de datos.
   * Restricción estricta: solo ejecutable por administradores autorizados (13961491-7 y 15486597-7).
   */
  static async generateDatabaseBackup(
    adminUser?: ProtectedUserCheckInput | null
  ): Promise<DatabaseBackupResult> {
    if (!adminUser || !isDatabaseBackupAdmin(adminUser)) {
      throw new Error(
        `Acceso denegado: La generación de respaldo JSON de la base de datos es exclusiva para administradores autorizados (${PRIVILEGED_ADMIN_RUTS_DISPLAY.join(', ')}).`
      );
    }

    const actor = {
      rut: adminUser.datosPersonales?.rut || adminUser.rut || '',
      username: adminUser.username || 'Admin',
      email: adminUser.user_email || adminUser.email || '',
    };

    const exportedAt = new Date();
    const client = getSupabaseClient();

    if (isSupabaseConfigured && client) {
      const [
        perfilesRes,
        datosRes,
        postitulosRes,
        experienciasRes,
        clicsLogRes,
      ] = await Promise.all([
        this.fetchAllTableRows('perfiles_usuarios', 'created_at'),
        this.fetchAllTableRows('datos_personales'),
        this.fetchAllTableRows('postitulos'),
        this.fetchAllTableRows('experiencia_laboral'),
        this.fetchAllTableRows('candidatos_clics_log', 'created_at'),
      ]);

      // Las 4 tablas troncales son obligatorias; si fallan, propagar el error
      const coreErrors = [
        perfilesRes.errorMessage,
        datosRes.errorMessage,
        postitulosRes.errorMessage,
        experienciasRes.errorMessage,
      ].filter((msg): msg is string => Boolean(msg));

      if (coreErrors.length > 0) {
        throw new Error(`No se pudo completar el respaldo de Supabase: ${coreErrors.join(' | ')}`);
      }

      const warnings: string[] = [];
      let clicsRows = clicsLogRes.rows;

      // Si la tabla de logs de auditoría aún no existe en Supabase, incluir advertencia y fallback local
      if (clicsLogRes.errorMessage) {
        warnings.push(
          `${clicsLogRes.errorMessage}. Se incluyeron los registros locales disponibles como respaldo complementario.`
        );
        clicsRows = mockStore.getClicsLogs() as unknown as Record<string, unknown>[];
      }

      const payload = buildDatabaseBackupPayload(
        {
          perfiles_usuarios: perfilesRes.rows,
          datos_personales: datosRes.rows,
          postitulos: postitulosRes.rows,
          experiencia_laboral: experienciasRes.rows,
          candidatos_clics_log: clicsRows,
        },
        {
          source: 'supabase',
          exportedBy: actor,
          exportedAt,
          warnings,
        }
      );

      return {
        payload,
        jsonContent: serializeBackupToJson(payload),
        filename: formatBackupFilename(exportedAt),
      };
    }

    // Fallback para entorno sin Supabase configurado (almacenamiento local)
    const payload = buildDatabaseBackupPayload(
      {
        perfiles_usuarios: mockStore.getUsers() as unknown as Record<string, unknown>[],
        datos_personales: mockStore.getDatosPersonales() as unknown as Record<string, unknown>[],
        postitulos: mockStore.getPostitulos() as unknown as Record<string, unknown>[],
        experiencia_laboral: mockStore.getExperiencias() as unknown as Record<string, unknown>[],
        candidatos_clics_log: mockStore.getClicsLogs() as unknown as Record<string, unknown>[],
      },
      {
        source: 'local_fallback',
        exportedBy: actor,
        exportedAt,
        warnings: ['Supabase no configurado en este entorno; respaldo generado desde almacenamiento local.'],
      }
    );

    return {
      payload,
      jsonContent: serializeBackupToJson(payload),
      filename: formatBackupFilename(exportedAt),
    };
  }
}

export { isDatabaseBackupAdmin } from '../utils/userSecurity';
