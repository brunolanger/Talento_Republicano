/**
 * Utilidades de validación y seguridad para cuentas de usuario
 */

export interface ProtectedUserCheckInput {
  username?: string;
  user_email?: string;
  email?: string;
  datosPersonales?: { rut?: string } | null;
  rut?: string;
  rol?: string;
}

/**
 * RUNs normalizados (sin puntos ni guion) de los administradores autorizados
 * para acceder a las herramientas avanzadas exclusivas del sistema:
 * - Estadísticas avanzadas de reclutamiento
 * - Administración de contraseñas de usuarios
 * - Respaldo JSON completo de la base de datos
 */
export const PRIVILEGED_ADMIN_RUTS: readonly string[] = Object.freeze([
  '139614917', // 13961491-7
  '154865977', // 15486597-7
]);

/**
 * RUNs en formato legible de los administradores autorizados para herramientas avanzadas.
 */
export const PRIVILEGED_ADMIN_RUTS_DISPLAY: readonly string[] = Object.freeze([
  '13961491-7',
  '15486597-7',
]);

/**
 * RUN autorizado en exclusiva para la herramienta de cambio masivo de contraseñas.
 */
export const BULK_PASSWORD_ADMIN_RUT = '139614917';
export const BULK_PASSWORD_ADMIN_RUT_DISPLAY = '13961491-7';

/**
 * RUN autorizado en exclusiva para la aplicación de correo POP3/SMTP institucional.
 */
export const POP_MAIL_ADMIN_RUT = '139614917';
export const POP_MAIL_ADMIN_RUT_DISPLAY = '13961491-7';

/**
 * Normaliza un RUN eliminando puntos, guiones y espacios en minúsculas.
 */
const normalizeRutClean = (rawRut?: string | null): string =>
  (rawRut || '').replace(/[^0-9kK]/g, '').toLowerCase();

/**
 * Determina de forma segura e insensible a mayúsculas/minúsculas y espacios si un perfil
 * corresponde a una cuenta protegida por el sistema que no puede ser eliminada.
 *
 * Cuenta protegida:
 * - Nombre de usuario: 'blanger'
 * - Correo electrónico: 'blanger@gmail.com'
 * - RUN: '13.961.491-7' / '139614917'
 */
export const isProtectedUser = (user?: ProtectedUserCheckInput | null): boolean => {
  if (!user) return false;

  const username = (user.username || '').toLowerCase().trim();
  const email = (user.user_email || user.email || '').toLowerCase().trim();
  const rawRut = user.datosPersonales?.rut || user.rut || '';
  const rutClean = normalizeRutClean(rawRut);

  return username === 'blanger' || email === 'blanger@gmail.com' || rutClean === '139614917';
};

/**
 * Determina si el usuario actual pertenece al grupo de administradores con privilegios
 * exclusivos de acceso a herramientas avanzadas (Estadísticas, Administración de Contraseñas
 * y Respaldo JSON de Base de Datos).
 * Requisito estricto: Rol Administrador y RUN autorizado (13961491-7 o 15486597-7).
 */
export const isPrivilegedAdmin = (user?: ProtectedUserCheckInput | null): boolean => {
  if (!user) return false;

  const role = (user.rol || '').trim().toLowerCase();
  if (role !== 'administrador') return false;

  const rawRut = user.datosPersonales?.rut || user.rut || '';
  const rutClean = normalizeRutClean(rawRut);
  if (!rutClean) return false;

  return PRIVILEGED_ADMIN_RUTS.includes(rutClean);
};

/**
 * Determina si el usuario actual tiene permisos exclusivos para acceder
 * a la pantalla de estadísticas avanzadas de reclutamiento.
 * Requisito estricto: Rol Administrador y RUN autorizado (13961491-7 o 15486597-7).
 */
export const isStatisticsAdmin = (user?: ProtectedUserCheckInput | null): boolean => {
  return isPrivilegedAdmin(user);
};

/**
 * Determina si el usuario actual tiene permisos exclusivos para administrar
 * las contraseñas de todos los usuarios del sistema (modo individual).
 * Requisito estricto: Rol Administrador y RUN autorizado (13961491-7 o 15486597-7).
 */
export const isPasswordAdmin = (user?: ProtectedUserCheckInput | null): boolean => {
  return isPrivilegedAdmin(user);
};

/**
 * Determina si el usuario actual tiene permisos exclusivos para acceder y ejecutar
 * la herramienta de cambio masivo de contraseñas por grupos.
 * Requisito estricto: Rol Administrador y RUN 13961491-7.
 */
export const isBulkPasswordAdmin = (user?: ProtectedUserCheckInput | null): boolean => {
  if (!user) return false;

  const role = (user.rol || '').trim().toLowerCase();
  if (role !== 'administrador') return false;

  const rawRut = user.datosPersonales?.rut || user.rut || '';
  const rutClean = normalizeRutClean(rawRut);

  return rutClean === BULK_PASSWORD_ADMIN_RUT;
};

/**
 * Determina si el usuario actual tiene permisos exclusivos para acceder
 * al cliente de correo POP3/SMTP institucional.
 * Requisito estricto: Rol Administrador y RUN 13961491-7.
 */
export const isPopMailAdmin = (user?: ProtectedUserCheckInput | null): boolean => {
  if (!user) return false;

  const role = (user.rol || '').trim().toLowerCase();
  if (role !== 'administrador') return false;

  const rawRut = user.datosPersonales?.rut || user.rut || '';
  const rutClean = normalizeRutClean(rawRut);

  return rutClean === POP_MAIL_ADMIN_RUT;
};

/**
 * Determina si el usuario actual tiene permisos exclusivos para generar y descargar
 * el respaldo JSON completo de la base de datos.
 * Requisito estricto: Rol Administrador y RUN autorizado (13961491-7 o 15486597-7).
 */
export const isDatabaseBackupAdmin = (user?: ProtectedUserCheckInput | null): boolean => {
  return isPrivilegedAdmin(user);
};

/**
 * Determina si los datos personales de un usuario pueden ser modificados desde el panel de administración.
 * Regla de negocio:
 *  - La opción de modificar está activa para todos los perfiles: Administrador, Reclutador y Candidato (Usuario).
 */
export const canModifyPersonalData = (user?: ProtectedUserCheckInput | null): boolean => {
  if (!user) return false;

  const role = (user.rol || '').trim().toLowerCase();
  // Activo para todos los perfiles de usuario
  return role === 'administrador' || role === 'usuario' || role === 'reclutador' || role === '';
};


