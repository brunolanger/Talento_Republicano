import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { RecruiterService } from '../../services/recruiterService';
import { CandidateTrackingService } from '../../services/candidateTrackingService';
import { CompleteCandidateProfile, RecruiterFilters } from '../../types/curriculum.types';
import { RecruiterFilterBar } from './RecruiterFilterBar';
import { RecruiterMetricsCards } from './RecruiterMetricsCards';
import { RubroInteractiveChart } from './RubroInteractiveChart';
import { CandidateDetailModal } from '../admin/CandidateDetailModal';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { EmptyState } from '../common/EmptyState';
import { generateAndPrintMinimalistCvPdf } from '../../utils/minimalistCvPdf';
import { 
  BarChart3, 
  Eye, 
  MapPin, 
  GraduationCap, 
  Briefcase, 
  RefreshCw,
  Printer
} from 'lucide-react';

export const RecruiterDashboard: React.FC = () => {
  const { user } = useAuth();
  const [candidates, setCandidates] = useState<CompleteCandidateProfile[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedCandidate, setSelectedCandidate] = useState<CompleteCandidateProfile | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState<boolean>(false);

  const defaultFilters: RecruiterFilters = {
    searchTerm: '',
    areaEstudio: 'Todas',
    areaTrabajo: 'Todas',
    rubro: 'Todos',
    minAnosExperiencia: 0,
  };

  const [filters, setFilters] = useState<RecruiterFilters>(defaultFilters);

  const loadCandidates = async () => {
    try {
      setLoading(true);
      const data = await RecruiterService.getEligibleCandidates();
      setCandidates(data);
    } catch (err) {
      console.error('Error cargando candidatos:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCandidates();
  }, []);

  const filteredCandidates = useMemo(() => {
    return RecruiterService.filterCandidates(candidates, filters);
  }, [candidates, filters]);

  const metrics = useMemo(() => {
    return RecruiterService.calculateMetrics(candidates);
  }, [candidates]);

  const handleOpenDetail = (c: CompleteCandidateProfile) => {
    setSelectedCandidate(c);
    setIsDetailOpen(true);
    // Registrar evento de clic y visualización por parte del reclutador
    CandidateTrackingService.logCandidateClick(c, user).catch(err => {
      console.warn('Error al registrar visualización de ficha:', err);
    });
  };

  const handlePrintCandidateCv = (c: CompleteCandidateProfile) => {
    try {
      generateAndPrintMinimalistCvPdf(
        c.datosPersonales,
        c.postitulos,
        c.experiencias,
        c.user_rut,
        { hideRut: true, hideAddress: true }
      );
      // Registrar interacción de visualización/impresión por parte del reclutador
      CandidateTrackingService.logCandidateClick(c, user).catch(err => {
        console.warn('Error al registrar impresión de ficha:', err);
      });
    } catch (err) {
      console.error('Error al imprimir CV desde Reclutamiento:', err);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Encabezado */}
      <div className="bg-white border border-republicano-border rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-republicano-navy text-xs font-bold font-condensed tracking-wider uppercase mb-2 border border-blue-100">
            <BarChart3 className="w-3.5 h-3.5 text-republicano-navy" /> Panel Analítico de Reclutamiento
          </div>
          <h1 className="text-2xl sm:text-3xl font-black font-display text-republicano-navy tracking-tight">
            Explorador de Talentos y Perfiles Curriculares
          </h1>
          <p className="text-xs text-republicano-gray mt-1">
            Búsqueda avanzada según especialización, área de desempeño y años de experiencia calculados.
          </p>
        </div>

        <button
          onClick={loadCandidates}
          disabled={loading}
          className="btn-republicano-secondary inline-flex items-center gap-2 px-5 py-2.5 font-bold font-condensed uppercase tracking-wider text-xs rounded-full transition-colors self-start md:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Actualizar Datos</span>
        </button>
      </div>

      {/* Métricas Visuales Principales */}
      <RecruiterMetricsCards metrics={metrics} />

      {/* Gráfico Interactivo de Distribución por Rubro (Estilo Power BI con Filtrado Cruzado) */}
      <RubroInteractiveChart
        candidates={candidates}
        selectedRubro={filters.rubro || 'Todos'}
        onSelectRubro={(rubro) => setFilters(prev => ({ ...prev, rubro }))}
      />

      {/* Filtros Dinámicos */}
      <RecruiterFilterBar
        filters={filters}
        onChangeFilters={setFilters}
        onResetFilters={() => setFilters(defaultFilters)}
        totalFiltered={filteredCandidates.length}
        totalOverall={candidates.length}
      />

      {/* Lista / Fichas de Postulantes Filtrados */}
      <div>
        <div className="flex items-center justify-between mb-4 px-1">
          <h3 className="text-base font-black font-condensed uppercase tracking-wider text-republicano-navy">
            Postulantes Seleccionados ({filteredCandidates.length})
          </h3>
          <span className="text-xs text-slate-500 font-medium">
            Ordenados por experiencia y postítulos
          </span>
        </div>

        {loading ? (
          <div className="py-20 flex justify-center bg-white rounded-3xl border border-republicano-border">
            <LoadingSpinner message="Analizando perfiles y aplicando filtros..." />
          </div>
        ) : filteredCandidates.length === 0 ? (
          <div className="bg-white rounded-3xl border border-republicano-border p-8">
            <EmptyState
              title="No se encontraron postulantes coincidentes"
              description="Intente flexibilizar los criterios de búsqueda (bajar años de experiencia mínima o seleccionar 'Todas las áreas')."
              actionText="Restablecer Filtros"
              onAction={() => setFilters(defaultFilters)}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredCandidates.map(candidate => {
              const dp = candidate.datosPersonales;
              if (!dp) return null;

              const fullName = `${dp.nombres} ${dp.apellido_paterno} ${dp.apellido_materno || ''}`.trim();
              const latestExp = candidate.experiencias[0] || null;

              return (
                <div
                  key={candidate.user_id}
                  className="bg-white border border-republicano-border hover:border-republicano-navy/40 rounded-3xl p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    {/* Encabezado Tarjeta */}
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div>
                        <h4 className="text-lg font-bold font-display text-republicano-navy leading-snug">
                          {fullName}
                        </h4>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          <span>{dp.comuna}, {dp.region}</span>
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <span className="text-xs font-black font-condensed tracking-wider uppercase text-republicano-navy bg-republicano-light px-3 py-1 rounded-full border border-slate-200 block whitespace-nowrap">
                          {candidate.totalExperienciaAnos || 0} años exp.
                        </span>
                        <button
                          type="button"
                          onClick={() => handlePrintCandidateCv(candidate)}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white text-[11px] font-bold font-condensed uppercase tracking-wider shadow-2xs hover:shadow-xs transition-all cursor-pointer whitespace-nowrap"
                          title={`Imprimir CV minimalista de ${fullName}`}
                        >
                          <Printer className="w-3 h-3 text-white shrink-0" />
                          <span>Imprimir CV</span>
                        </button>
                      </div>
                    </div>

                    {/* Resumen Postítulos */}
                    <div className="pt-3 border-t border-slate-100">
                      <div className="flex items-center gap-1.5 text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy mb-1.5">
                        <GraduationCap className="w-3.5 h-3.5 text-republicano-blue" />
                        <span>Postítulos ({candidate.postitulos.length})</span>
                      </div>

                      {candidate.postitulos.length > 0 ? (
                        <div className="space-y-1">
                          {candidate.postitulos.slice(0, 2).map((pos, idx) => (
                            <div key={pos.id || idx} className="text-xs text-slate-600 truncate font-medium">
                              • <span className="font-semibold text-slate-800">{pos.pos_titulo}</span>
                              <span className="text-slate-400 text-[11px] block pl-2">
                                {pos.pos_institucion} ({pos.pos_area_estudio})
                              </span>
                            </div>
                          ))}
                          {candidate.postitulos.length > 2 && (
                            <span className="text-[11px] text-republicano-blue font-bold pl-2">
                              +{candidate.postitulos.length - 2} postítulo(s) adicional(es)
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 italic">Sin postítulos registrados</span>
                      )}
                    </div>

                    {/* Resumen Cargo Actual */}
                    <div className="pt-3 border-t border-slate-100 mt-3">
                      <div className="flex items-center gap-1.5 text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy mb-1.5">
                        <Briefcase className="w-3.5 h-3.5 text-republicano-red" />
                        <span>Último Cargo Desempeñado</span>
                      </div>

                      {latestExp ? (
                        <div className="text-xs text-slate-700">
                          <p className="font-bold text-slate-800 truncate">{latestExp.exp_cargo}</p>
                          <p className="text-slate-500 font-medium truncate">{latestExp.exp_empresa} ({latestExp.exp_rubro})</p>
                          <span className="text-[11px] text-slate-400 block mt-0.5">
                            Periodo: {latestExp.exp_inicio} - {latestExp.exp_fin}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 italic">Sin experiencia laboral registrada</span>
                      )}
                    </div>
                  </div>

                  {/* Botón de Acción */}
                  <div className="mt-5 pt-3 border-t border-slate-100">
                    <button
                      onClick={() => handleOpenDetail(candidate)}
                      className="btn-republicano-secondary w-full py-2.5 px-3 font-bold font-condensed uppercase tracking-wider text-xs rounded-full transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Ver Ficha Curricular Completa</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Ficha Completa */}
      <CandidateDetailModal
        candidate={selectedCandidate}
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        hideRut={true}
        hideAddress={true}
      />
    </div>
  );
};
