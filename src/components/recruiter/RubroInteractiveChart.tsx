import React, { useState, useMemo } from 'react';
import { CompleteCandidateProfile, RubroDistributionItem } from '../../types/curriculum.types';
import { calculateRubroDistribution } from '../../utils/rubroDistribution';
import { 
  BarChart3, 
  Filter, 
  X, 
  ArrowDownWideNarrow, 
  ArrowDownAZ, 
  CheckCircle2, 
  Layers,
  Sparkles
} from 'lucide-react';

interface RubroInteractiveChartProps {
  candidates: CompleteCandidateProfile[];
  selectedRubro: string;
  onSelectRubro: (rubro: string) => void;
}

type SortMode = 'count' | 'alpha';
type LimitMode = 6 | 10 | 'all';

export const RubroInteractiveChart: React.FC<RubroInteractiveChartProps> = ({
  candidates,
  selectedRubro,
  onSelectRubro,
}) => {
  const [sortMode, setSortMode] = useState<SortMode>('count');
  const [limitMode, setLimitMode] = useState<LimitMode>(8 as any);

  // Capa de lógica pura de agregación (SoC)
  const fullDistribution: RubroDistributionItem[] = useMemo(() => {
    return calculateRubroDistribution(candidates);
  }, [candidates]);

  // Ordenamiento
  const sortedDistribution = useMemo(() => {
    const list = [...fullDistribution];
    if (sortMode === 'alpha') {
      return list.sort((a, b) => a.rubro.localeCompare(b.rubro));
    }
    return list.sort((a, b) => b.candidateCount - a.candidateCount || a.rubro.localeCompare(b.rubro));
  }, [fullDistribution, sortMode]);

  // Límite visible para mantener compacidad
  const visibleItems = useMemo(() => {
    if (limitMode === 'all') return sortedDistribution;
    return sortedDistribution.slice(0, Number(limitMode));
  }, [sortedDistribution, limitMode]);

  const maxCandidateCount = useMemo(() => {
    if (fullDistribution.length === 0) return 1;
    return Math.max(...fullDistribution.map(item => item.candidateCount), 1);
  }, [fullDistribution]);

  const isFilterActive = Boolean(selectedRubro && selectedRubro !== 'Todos');

  const handleBarClick = (rubro: string) => {
    if (selectedRubro.trim().toLowerCase() === rubro.trim().toLowerCase()) {
      onSelectRubro('Todos');
    } else {
      onSelectRubro(rubro);
    }
  };

  const handleClearFilter = () => {
    onSelectRubro('Todos');
  };

  return (
    <div className="bg-white border border-republicano-border rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-sm transition-all">
      {/* Encabezado Compacto */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3 mb-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-blue-50 text-republicano-navy flex items-center justify-center flex-shrink-0">
            <BarChart3 className="w-4 h-4 text-republicano-navy" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-black font-display text-republicano-navy tracking-tight leading-none">
                Distribución por Rubro Laboral
              </h3>
              <span className="hidden md:inline-flex items-center gap-1 text-[10px] font-bold font-condensed uppercase tracking-wider text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                <Sparkles className="w-2.5 h-2.5 text-amber-500" /> Power BI
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5 leading-none">
              Haz clic en una barra vertical para filtrar postulantes
            </p>
          </div>
        </div>

        {/* Acciones y Controles Compactos */}
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {/* Chip de Filtro Activo */}
          {isFilterActive && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-republicano-red/10 border border-republicano-red/30 text-republicano-red text-xs font-bold font-condensed uppercase tracking-wider animate-in fade-in duration-150">
              <Filter className="w-3 h-3" />
              <span className="max-w-[120px] truncate" title={selectedRubro}>
                {selectedRubro}
              </span>
              <button
                type="button"
                onClick={handleClearFilter}
                className="hover:bg-republicano-red hover:text-white rounded-full p-0.5 transition-colors cursor-pointer"
                title="Quitar filtro de rubro"
                aria-label="Quitar filtro"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Selector de Orden */}
          <div className="inline-flex rounded-lg border border-slate-200 bg-republicano-light p-0.5">
            <button
              type="button"
              onClick={() => setSortMode('count')}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold font-condensed uppercase tracking-wider transition-all cursor-pointer ${
                sortMode === 'count'
                  ? 'bg-white text-republicano-navy shadow-2xs'
                  : 'text-slate-500 hover:text-republicano-navy'
              }`}
              title="Ordenar por cantidad de postulantes"
            >
              <ArrowDownWideNarrow className="w-3 h-3" />
              <span>Mayor</span>
            </button>
            <button
              type="button"
              onClick={() => setSortMode('alpha')}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold font-condensed uppercase tracking-wider transition-all cursor-pointer ${
                sortMode === 'alpha'
                  ? 'bg-white text-republicano-navy shadow-2xs'
                  : 'text-slate-500 hover:text-republicano-navy'
              }`}
              title="Ordenar alfabéticamente"
            >
              <ArrowDownAZ className="w-3 h-3" />
              <span>A-Z</span>
            </button>
          </div>

          {/* Selector de Límite Compacto */}
          {fullDistribution.length > 6 && (
            <div className="inline-flex rounded-lg border border-slate-200 bg-republicano-light p-0.5 text-[11px] font-bold font-condensed uppercase">
              <button
                type="button"
                onClick={() => setLimitMode(6)}
                className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                  limitMode === 6
                    ? 'bg-white text-republicano-navy shadow-2xs'
                    : 'text-slate-500 hover:text-republicano-navy'
                }`}
              >
                Top 6
              </button>
              <button
                type="button"
                onClick={() => setLimitMode(10)}
                className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                  limitMode === 10
                    ? 'bg-white text-republicano-navy shadow-2xs'
                    : 'text-slate-500 hover:text-republicano-navy'
                }`}
              >
                Top 10
              </button>
              {fullDistribution.length > 10 && (
                <button
                  type="button"
                  onClick={() => setLimitMode('all')}
                  className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                    limitMode === 'all'
                      ? 'bg-white text-republicano-navy shadow-2xs'
                      : 'text-slate-500 hover:text-republicano-navy'
                  }`}
                >
                  Todos ({fullDistribution.length})
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Cuerpo del Gráfico: Columnas Verticales Interactivas */}
      {fullDistribution.length === 0 ? (
        <div className="py-8 px-4 text-center">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-2">
            <Layers className="w-5 h-5" />
          </div>
          <p className="text-xs font-bold font-display text-republicano-navy">
            Sin datos de rubros laborales
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Los postulantes analizados aún no registran rubros asociados.
          </p>
        </div>
      ) : (
        <div className="relative">
          {/* Líneas de Guía Sutiles de Fondo */}
          <div className="absolute inset-x-0 top-6 bottom-14 flex flex-col justify-between pointer-events-none opacity-40">
            <div className="border-b border-dashed border-slate-200 w-full" />
            <div className="border-b border-dashed border-slate-200 w-full" />
            <div className="border-b border-slate-200 w-full" />
          </div>

          {/* Contenedor de Barras Verticales con Scroll Horizontal Suave en Pantallas Pequeñas */}
          <div className="overflow-x-auto pb-1 scrollbar-thin">
            <div className="flex items-end justify-between gap-2 sm:gap-3 h-44 sm:h-48 pt-4 pb-1 min-w-full">
              {visibleItems.map(item => {
                const isSelected =
                  isFilterActive &&
                  selectedRubro.trim().toLowerCase() === item.rubro.trim().toLowerCase();
                const isDimmed = isFilterActive && !isSelected;
                
                // Altura proporcional calculada sobre la escala máxima
                const heightPercent = Math.max(
                  Math.round((item.candidateCount / maxCandidateCount) * 100),
                  12
                );

                return (
                  <div
                    key={item.rubro}
                    onClick={() => handleBarClick(item.rubro)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={e => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleBarClick(item.rubro);
                      }
                    }}
                    className={`group flex flex-col items-center flex-1 min-w-[56px] sm:min-w-[70px] max-w-[100px] h-full justify-end cursor-pointer select-none transition-all duration-200 ${
                      isSelected
                        ? 'scale-[1.02]'
                        : isDimmed
                        ? 'opacity-35 hover:opacity-85'
                        : 'opacity-100 hover:scale-[1.01]'
                    }`}
                    title={
                      isSelected
                        ? `Filtro activo: ${item.rubro}. Clic para quitar filtro.`
                        : `${item.rubro}: ${item.candidateCount} postulantes (${item.percentage}%) • Clic para filtrar`
                    }
                  >
                    {/* Indicador Numérico Superior (Badge) */}
                    <div className="flex flex-col items-center mb-1.5 transition-transform duration-200 group-hover:-translate-y-0.5">
                      {isSelected && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-republicano-navy mb-0.5 animate-in zoom-in-50 duration-150" />
                      )}
                      <div className="flex items-baseline gap-0.5">
                        <span
                          className={`text-xs sm:text-sm font-black font-condensed leading-none ${
                            isSelected
                              ? 'text-republicano-navy'
                              : 'text-slate-700 group-hover:text-republicano-navy'
                          }`}
                        >
                          {item.candidateCount}
                        </span>
                        <span className="text-[9px] font-semibold text-slate-400">
                          {item.percentage}%
                        </span>
                      </div>
                    </div>

                    {/* Barra Vertical PowerBI con Riel y Animación */}
                    <div className="w-full flex justify-center items-end flex-1 max-h-[110px] sm:max-h-[125px]">
                      <div className="w-8 sm:w-11 h-full bg-slate-100/80 rounded-t-lg sm:rounded-t-xl flex items-end p-0.5 overflow-hidden">
                        <div
                          style={{ height: `${heightPercent}%` }}
                          className={`w-full rounded-t-md sm:rounded-t-lg transition-all duration-300 ease-out ${
                            isSelected
                              ? 'bg-republicano-navy shadow-md ring-2 ring-republicano-navy/20'
                              : isDimmed
                              ? 'bg-slate-400'
                              : 'bg-gradient-to-t from-republicano-navy to-republicano-blue group-hover:brightness-110 shadow-2xs'
                          }`}
                        />
                      </div>
                    </div>

                    {/* Línea Base */}
                    <div className="w-full h-0.5 bg-slate-200 mt-1" />

                    {/* Etiqueta Inferior del Rubro */}
                    <div className="w-full pt-1.5 px-0.5 text-center">
                      <span
                        className={`block text-[10px] sm:text-[11px] font-bold font-condensed uppercase tracking-wider leading-tight line-clamp-2 transition-colors ${
                          isSelected
                            ? 'text-republicano-navy font-black'
                            : 'text-slate-600 group-hover:text-republicano-navy'
                        }`}
                        title={item.rubro}
                      >
                        {item.rubro}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Pie de Gráfico Compacto */}
      {fullDistribution.length > 0 && (
        <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-medium">
          <div>
            Mostrando {visibleItems.length} de {fullDistribution.length} rubros
            {candidates.length > 0 && (
              <span className="ml-1 text-slate-500 font-semibold">
                • {candidates.length} postulantes
              </span>
            )}
          </div>
          <div className="text-[10px] sm:text-[11px] font-condensed uppercase tracking-wider text-slate-500 font-bold flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Filtrado interactivo Power BI
          </div>
        </div>
      )}
    </div>
  );
};
