/**
 * Utilidades de validación y seguridad para cuentas de usuario
 */

export interface ProtectedUserCheckInput {
  username?: string;
  user_email?: string;
  email?: string;
  datosPersonales?: { rut?: string } | null;
  rut?: string;
}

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
  const rutClean = rawRut.replace(/[^0-9kK]/g, '').toLowerCase();

  return username === 'blanger' || email === 'blanger@gmail.com' || rutClean === '139614917';
};
