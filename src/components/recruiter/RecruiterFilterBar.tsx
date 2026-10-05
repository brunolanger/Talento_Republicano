import React from 'react';
import { RecruiterFilters } from '../../types/curriculum.types';
import { 
  AREAS_ESTUDIO_COMUNES, 
  AREAS_TRABAJO_COMUNES, 
  RUBROS_COMUNES 
} from '../../constants/catalogs';
import { Search, Filter, RotateCcw } from 'lucide-react';

interface RecruiterFilterBarProps {
  filters: RecruiterFilters;
  onChangeFilters: (newFilters: RecruiterFilters) => void;
  onResetFilters: () => void;
  totalFiltered: number;
  totalOverall: number;
}

export const RecruiterFilterBar: React.FC<RecruiterFilterBarProps> = ({
  filters,
  onChangeFilters,
  onResetFilters,
  totalFiltered,
  totalOverall,
}) => {
  const handleChange = (name: keyof RecruiterFilters, value: any) => {
    onChangeFilters({
      ...filters,
      [name]: value,
    });
  };

  const experiencePresets = [
    { label: 'Todos', value: 0 },
    { label: '1+ años', value: 1 },
    { label: '3+ años', value: 3 },
    { label: '5+ años', value: 5 },
    { label: '8+ años', value: 8 },
  ];

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
      <div className="flex flex-col md:flex-row items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-blue-800" />
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
            Filtros Avanzados de Selección
          </h3>
          <span className="text-xs font-semibold bg-blue-50 text-blue-800 px-2 py-0.5 rounded-full border border-blue-100">
            {totalFiltered} de {totalOverall} postulantes
          </span>
        </div>

        <button
          onClick={onResetFilters}
          className="text-xs font-semibold text-slate-500 hover:text-blue-800 flex items-center gap-1 transition-colors self-end md:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Restablecer Filtros</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Buscador de Texto */}
        <div>
          <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">
            Búsqueda General
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={filters.searchTerm || ''}
              onChange={e => handleChange('searchTerm', e.target.value)}
              placeholder="RUT, nombre o palabra..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white text-slate-800 font-medium"
            />
          </div>
        </div>

        {/* Filtro Profesión / Área de Estudio */}
        <div>
          <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">
            Área de Estudio / Postítulo
          </label>
          <select
            value={filters.areaEstudio || 'Todas'}
            onChange={e => handleChange('areaEstudio', e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white text-slate-800 font-medium"
          >
            <option value="Todas">Todas las áreas</option>
            {AREAS_ESTUDIO_COMUNES.map(a => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        </div>

        {/* Filtro Actividad / Área de Trabajo */}
        <div>
          <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">
            Área de Trabajo
          </label>
          <select
            value={filters.areaTrabajo || 'Todas'}
            onChange={e => handleChange('areaTrabajo', e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white text-slate-800 font-medium"
          >
            <option value="Todas">Todas las áreas laborales</option>
            {AREAS_TRABAJO_COMUNES.map(a => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        </div>

        {/* Filtro Rubro */}
        <div>
          <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">
            Rubro o Sector
          </label>
          <select
            value={filters.rubro || 'Todos'}
            onChange={e => handleChange('rubro', e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white text-slate-800 font-medium"
          >
            <option value="Todos">Todos los rubros</option>
            {RUBROS_COMUNES.map(r => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Selector de Experiencia Mínima */}
      <div className="pt-2 flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mr-2">
          Años de Experiencia Mínima:
        </span>
        {experiencePresets.map(preset => (
          <button
            key={preset.value}
            type="button"
            onClick={() => handleChange('minAnosExperiencia', preset.value)}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              (filters.minAnosExperiencia || 0) === preset.value
                ? 'bg-blue-800 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>
    </div>
  );
};
