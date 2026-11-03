export type UserRole = 'Usuario' | 'Administrador' | 'Reclutador';

/**
 * Normaliza cualquier variante de cadena de rol proveniente de BD o API
 * a los valores válidos: 'Administrador' | 'Reclutador' | 'Usuario'.
 */
export function normalizeRole(rawRol?: string | null): UserRole {
  const r = (rawRol || '').trim().toLowerCase();
  if (r === 'administrador') return 'Administrador';
  if (r === 'reclutador') return 'Reclutador';
  return 'Usuario';
}

/**
 * Determina si un rol corresponde a Reclutador
 */
export function isRecruiter(rawRol?: string | null): boolean {
  return normalizeRole(rawRol) === 'Reclutador';
}

/**
 * Determina si un rol corresponde a Administrador
 */
export function isAdmin(rawRol?: string | null): boolean {
  return normalizeRole(rawRol) === 'Administrador';
}

/**
 * Determina si un usuario solo tiene acceso a la ficha/currículum de candidato
 */
export function isCandidateOnlyUser(user?: { rol?: string | null } | null): boolean {
  if (!user || !user.rol) return true;
  const role = normalizeRole(user.rol);
  return role !== 'Administrador' && role !== 'Reclutador';
}
