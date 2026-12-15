import { AdminService } from './adminService';
import { 
  CompleteCandidateProfile, 
  RecruiterFilters, 
  RecruiterMetrics, 
  RubroDistributionItem 
} from '../types/curriculum.types';
import { isCandidateEligibleForRecruitment } from '../utils/recruitmentEligibility';
import { calculateRubroDistribution } from '../utils/rubroDistribution';

export class RecruiterService {
  /**
   * Evalúa si un candidato es elegible para participar en el módulo de reclutamiento
   */
  static isEligible(candidate: CompleteCandidateProfile | null | undefined): boolean {
    return isCandidateEligibleForRecruitment(candidate);
  }

  /**
   * Ordena candidatos de forma descendente según años de experiencia (y en caso de empate, por cantidad de postítulos)
   */
  static sortCandidatesByExperienceDesc(
    candidates: CompleteCandidateProfile[]
  ): CompleteCandidateProfile[] {
    return [...candidates].sort((a, b) => {
      const expA = a.totalExperienciaAnos || 0;
      const expB = b.totalExperienciaAnos || 0;
      if (expB !== expA) {
        return expB - expA;
      }
      return (b.postitulos?.length || 0) - (a.postitulos?.length || 0);
    });
  }

  /**
   * Obtiene todos los candidatos elegibles para reclutamiento:
   * Requiere contar con ficha de datos personales y haber otorgado expresamente
   * la autorización para búsquedas profesionales (`datosPersonales.autorizo === true`).
   * De no consentir, no se visualizará en el módulo de reclutamiento.
   */
  static async getEligibleCandidates(): Promise<CompleteCandidateProfile[]> {
    const all = await AdminService.getAllCandidates();
    const eligible = all.filter(c => isCandidateEligibleForRecruitment(c));
    return this.sortCandidatesByExperienceDesc(eligible);
  }

  /**
   * Aplica filtros dinámicos sobre los candidatos y ordena por años de experiencia descendente
   */
  static filterCandidates(
    candidates: CompleteCandidateProfile[],
    filters: RecruiterFilters
  ): CompleteCandidateProfile[] {
    const filtered = candidates.filter(candidate => {
      const dp = candidate.datosPersonales;
      if (!dp) return false;

      // 1. Filtro de búsqueda general (Nombres/Apellidos, Títulos o Cargos, sin RUT)
      if (filters.searchTerm && filters.searchTerm.trim() !== '') {
        const term = filters.searchTerm.toLowerCase().trim();
        const fullName = `${dp.nombres} ${dp.apellido_paterno} ${dp.apellido_materno || ''}`.toLowerCase();
        const nameMatches = fullName.includes(term);
        const postituloMatches = candidate.postitulos.some(
          p =>
            (p.pos_titulo || '').toLowerCase().includes(term) ||
            (p.pos_institucion || '').toLowerCase().includes(term)
        );
        const expMatches = candidate.experiencias.some(
          e =>
            (e.exp_cargo || '').toLowerCase().includes(term) ||
            (e.exp_empresa || '').toLowerCase().includes(term) ||
            (e.exp_descripcion || '').toLowerCase().includes(term)
        );
        if (!nameMatches && !postituloMatches && !expMatches) {
          return false;
        }
      }

      // 2. Filtro por Área de Estudio o Título
      if (filters.areaEstudio && filters.areaEstudio !== 'Todas') {
        const targetArea = filters.areaEstudio.toLowerCase();
        const matchesArea = candidate.postitulos.some(
          p => p.pos_area_estudio.toLowerCase().includes(targetArea) ||
               p.pos_titulo.toLowerCase().includes(targetArea)
        );
        if (!matchesArea) return false;
      }

      // 3. Filtro por Área de Trabajo o Rubro
      if (filters.areaTrabajo && filters.areaTrabajo !== 'Todas') {
        const targetWork = filters.areaTrabajo.toLowerCase();
        const matchesWork = candidate.experiencias.some(
          e => e.exp_area_trabajo.toLowerCase().includes(targetWork) ||
               e.exp_rubro.toLowerCase().includes(targetWork)
        );
        if (!matchesWork) return false;
      }

      // 4. Filtro por Rubro específico
      if (filters.rubro && filters.rubro !== 'Todos') {
        const targetRubro = filters.rubro.toLowerCase();
        const matchesRubro = candidate.experiencias.some(
          e => e.exp_rubro.toLowerCase().includes(targetRubro)
        );
        if (!matchesRubro) return false;
      }

      // 5. Filtro por Años Mínimos de Experiencia
      if (filters.minAnosExperiencia && filters.minAnosExperiencia > 0) {
        const candidateYears = candidate.totalExperienciaAnos || 0;
        if (candidateYears < filters.minAnosExperiencia) {
          return false;
        }
      }

      return true;
    });

    return this.sortCandidatesByExperienceDesc(filtered);
  }

  /**
   * Calcula métricas estadísticas para el Dashboard de Reclutador
   */
  static calculateMetrics(candidates: CompleteCandidateProfile[]): RecruiterMetrics {
    const totalPostulantes = candidates.length;
    if (totalPostulantes === 0) {
      return {
        totalPostulantes: 0,
        postulantesConPostitulo: 0,
        postulantesConExperiencia: 0,
        promedioAnosExperiencia: 0,
        topAreasEstudio: [],
        topRubros: [],
      };
    }

    let conPostitulo = 0;
    let conExperiencia = 0;
    let sumAnos = 0;

    const areaCount: Record<string, number> = {};
    const rubroCount: Record<string, number> = {};

    candidates.forEach(c => {
      if (c.postitulos.length > 0) conPostitulo++;
      if (c.experiencias.length > 0) conExperiencia++;
      sumAnos += c.totalExperienciaAnos || 0;

      c.postitulos.forEach(p => {
        const area = p.pos_area_estudio || 'Otra';
        areaCount[area] = (areaCount[area] || 0) + 1;
      });

      c.experiencias.forEach(e => {
        const rubro = e.exp_rubro || 'Otro';
        rubroCount[rubro] = (rubroCount[rubro] || 0) + 1;
      });
    });

    const topAreasEstudio = Object.entries(areaCount)
      .map(([area, count]) => ({ area, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const topRubros = Object.entries(rubroCount)
      .map(([rubro, count]) => ({ rubro, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const promedioAnosExperiencia = Math.round((sumAnos / totalPostulantes) * 10) / 10;

    return {
      totalPostulantes,
      postulantesConPostitulo: conPostitulo,
      postulantesConExperiencia: conExperiencia,
      promedioAnosExperiencia,
      topAreasEstudio,
      topRubros,
    };
  }

  /**
   * Calcula la distribución de candidatos únicos y experiencias por rubro laboral
   * para visualizaciones analíticas e interactivas con filtrado cruzado estilo Power BI.
   */
  static calculateRubroDistribution(
    candidates: CompleteCandidateProfile[]
  ): RubroDistributionItem[] {
    return calculateRubroDistribution(candidates);
  }
}
