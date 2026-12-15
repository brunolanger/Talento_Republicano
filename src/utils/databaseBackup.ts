/**
 * Utilidades puras e inmutables para construir y serializar
 * el archivo JSON de respaldo completo de la base de datos.
 */

export type BackupDataSource = 'supabase' | 'local_fallback';

export interface DatabaseBackupTables {
  perfiles_usuarios: Record<string, unknown>[];
  datos_personales: Record<string, unknown>[];
  postitulos: Record<string, unknown>[];
  experiencia_laboral: Record<string, unknown>[];
  candidatos_clics_log: Record<string, unknown>[];
}

export interface DatabaseBackupTableCounts {
  perfiles_usuarios: number;
  datos_personales: number;
  postitulos: number;
  experiencia_laboral: number;
  candidatos_clics_log: number;
  total_records: number;
}

export interface DatabaseBackupActor {
  rut: string;
  username: string;
  email: string;
}

export interface DatabaseBackupMetadata {
  version: string;
  application: string;
  exported_at: string;
  source: BackupDataSource;
  exported_by: DatabaseBackupActor;
  counts: DatabaseBackupTableCounts;
  warnings: string[];
}

export interface DatabaseBackupPayload {
  metadata: DatabaseBackupMetadata;
  tables: DatabaseBackupTables;
}

export interface BuildBackupOptions {
  source: BackupDataSource;
  exportedBy?: Partial<DatabaseBackupActor> | null;
  exportedAt?: Date;
  warnings?: string[];
}

const BACKUP_SCHEMA_VERSION = '1.0.0';
const BACKUP_APPLICATION_NAME = 'Talento Republicano';
const BACKUP_FILENAME_PREFIX = 'respaldo_bd_talento_republicano';

/**
 * Clona superficialmente un arreglo de registros para garantizar inmutabilidad
 * y manejar de forma segura entradas nulas o indefinidas.
 */
const cloneRowsSafely = (rows?: readonly Record<string, unknown>[] | null): Record<string, unknown>[] => {
  if (!Array.isArray(rows) || rows.length === 0) {
    return [];
  }
  return rows.map(row => (row && typeof row === 'object' ? { ...row } : {}));
};

/**
 * Construye el payload inmutable del respaldo completo de base de datos,
 * incluyendo metadatos de auditoría y conteo exacto por tabla.
 */
export const buildDatabaseBackupPayload = (
  rawTables?: Partial<DatabaseBackupTables> | null,
  options?: Partial<BuildBackupOptions> | null
): DatabaseBackupPayload => {
  const perfilesUsuarios = cloneRowsSafely(rawTables?.perfiles_usuarios);
  const datosPersonales = cloneRowsSafely(rawTables?.datos_personales);
  const postitulos = cloneRowsSafely(rawTables?.postitulos);
  const experienciaLaboral = cloneRowsSafely(rawTables?.experiencia_laboral);
  const candidatosClicsLog = cloneRowsSafely(rawTables?.candidatos_clics_log);

  const counts: DatabaseBackupTableCounts = {
    perfiles_usuarios: perfilesUsuarios.length,
    datos_personales: datosPersonales.length,
    postitulos: postitulos.length,
    experiencia_laboral: experienciaLaboral.length,
    candidatos_clics_log: candidatosClicsLog.length,
    total_records:
      perfilesUsuarios.length +
      datosPersonales.length +
      postitulos.length +
      experienciaLaboral.length +
      candidatosClicsLog.length,
  };

  const exportedAtDate = options?.exportedAt instanceof Date && !Number.isNaN(options.exportedAt.getTime())
    ? options.exportedAt
    : new Date();

  const warnings = Array.isArray(options?.warnings)
    ? options.warnings.filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
    : [];

  return {
    metadata: {
      version: BACKUP_SCHEMA_VERSION,
      application: BACKUP_APPLICATION_NAME,
      exported_at: exportedAtDate.toISOString(),
      source: options?.source === 'supabase' ? 'supabase' : 'local_fallback',
      exported_by: {
        rut: (options?.exportedBy?.rut || '').trim(),
        username: (options?.exportedBy?.username || '').trim(),
        email: (options?.exportedBy?.email || '').trim(),
      },
      counts,
      warnings,
    },
    tables: {
      perfiles_usuarios: perfilesUsuarios,
      datos_personales: datosPersonales,
      postitulos,
      experiencia_laboral: experienciaLaboral,
      candidatos_clics_log: candidatosClicsLog,
    },
  };
};

/**
 * Formatea un nombre de archivo determinista y seguro para cualquier sistema operativo.
 * Ejemplo: respaldo_bd_talento_republicano_2026-12-01_10-25-30.json
 */
export const formatBackupFilename = (date: Date = new Date()): string => {
  const validDate = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  const pad = (value: number): string => String(value).padStart(2, '0');

  const year = validDate.getFullYear();
  const month = pad(validDate.getMonth() + 1);
  const day = pad(validDate.getDate());
  const hours = pad(validDate.getHours());
  const minutes = pad(validDate.getMinutes());
  const seconds = pad(validDate.getSeconds());

  return `${BACKUP_FILENAME_PREFIX}_${year}-${month}-${day}_${hours}-${minutes}-${seconds}.json`;
};

/**
 * Serializa el respaldo a JSON legible con indentación estándar de 2 espacios.
 */
export const serializeBackupToJson = (payload: DatabaseBackupPayload): string => {
  return JSON.stringify(payload, null, 2);
};
