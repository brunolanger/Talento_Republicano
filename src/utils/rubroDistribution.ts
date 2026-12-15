import type { CompleteCandidateProfile, RubroDistributionItem } from '../types/curriculum.types.ts';

/**
 * Calcula la distribución analítica de postulantes por rubro laboral.
 * Diseñado para alimentar dashboards y gráficos interactivos estilo Power BI con filtrado cruzado.
 *
 * @param candidates Lista de perfiles completos de postulantes elegibles
 * @returns Lista ordenada de rubros con métricas de candidatos únicos, porcentajes y frecuencias
 */
export function calculateRubroDistribution(
  candidates: CompleteCandidateProfile[] | null | undefined
): RubroDistributionItem[] {
  if (!candidates || !Array.isArray(candidates) || candidates.length === 0) {
    return [];
  }

  const totalCandidates = candidates.length;
  const rubroMap: Record<
    string,
    { candidateKeys: Set<string>; experienceCount: number }
  > = {};

  candidates.forEach((candidate, index) => {
    if (!candidate) return;

    // Identificador único y estable del candidato
    const candidateKey =
      candidate.user_id ||
      candidate.user_email ||
      candidate.datosPersonales?.rut ||
      `candidate_idx_${index}`;

    const candidateRubrosSeen = new Set<string>();
    const experiencias = candidate.experiencias || [];

    experiencias.forEach(exp => {
      if (!exp) return;
      const rawRubro = (exp.exp_rubro || '').trim();
      if (!rawRubro) return;

      if (!rubroMap[rawRubro]) {
        rubroMap[rawRubro] = {
          candidateKeys: new Set<string>(),
          experienceCount: 0,
        };
      }

      rubroMap[rawRubro].experienceCount += 1;

      if (!candidateRubrosSeen.has(rawRubro)) {
        rubroMap[rawRubro].candidateKeys.add(candidateKey);
        candidateRubrosSeen.add(rawRubro);
      }
    });
  });

  return Object.entries(rubroMap)
    .map(([rubro, data]) => {
      const candidateCount = data.candidateKeys.size;
      const percentage =
        totalCandidates > 0
          ? Math.round((candidateCount / totalCandidates) * 1000) / 10
          : 0;

      return {
        rubro,
        candidateCount,
        percentage,
        experienceCount: data.experienceCount,
      };
    })
    .sort((a, b) => {
      if (b.candidateCount !== a.candidateCount) {
        return b.candidateCount - a.candidateCount;
      }
      return a.rubro.localeCompare(b.rubro);
    });
}
