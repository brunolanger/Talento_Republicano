import type { CompleteCandidateProfile } from '../types/curriculum.types.ts';

/**
 * Evalúa si un candidato es elegible para participar y visualizarse en el módulo de Reclutamiento.
 * 
 * Regla de Negocio:
 * Requiere contar con ficha de datos personales y haber otorgado expresamente:
 * 1. Declaración de veracidad (`datosPersonales.he_leido === true`)
 * 2. Autorización para búsquedas profesionales (`datosPersonales.autorizo === true`)
 * De no consentir alguna de ellas, no se visualizará en el módulo de reclutamiento.
 */
export function isCandidateEligibleForRecruitment(
  candidate: { datosPersonales?: { autorizo?: boolean | null; he_leido?: boolean | null } | null } | null | undefined
): boolean {
  if (!candidate || !candidate.datosPersonales) {
    return false;
  }
  return Boolean(candidate.datosPersonales.autorizo) && Boolean(candidate.datosPersonales.he_leido);
}
