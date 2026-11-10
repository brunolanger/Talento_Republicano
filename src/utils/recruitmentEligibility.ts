import type { CompleteCandidateProfile } from '../types/curriculum.types.ts';

/**
 * Evalúa si un candidato es elegible para participar y visualizarse en el módulo de Reclutamiento.
 * 
 * Regla de Negocio:
 * Requiere contar con ficha de datos personales y haber otorgado expresamente
 * la autorización para búsquedas profesionales (`datosPersonales.autorizo === true`).
 * De no consentir, no se visualizará en el módulo de reclutamiento.
 */
export function isCandidateEligibleForRecruitment(
  candidate: { datosPersonales?: { autorizo?: boolean | null } | null } | null | undefined
): boolean {
  if (!candidate || !candidate.datosPersonales) {
    return false;
  }
  return Boolean(candidate.datosPersonales.autorizo);
}
