import React, { useState, useRef, useEffect, useId, useMemo } from 'react';
import { 
  SEGMENTOS_ESTUDIO, 
  SegmentoEstudio, 
  OTRA_AREA_OPCION, 
  getSegmentoByArea 
} from '../../constants/studyAreas';
import { 
  ChevronDown, 
  Check, 
  Search, 
  X, 
  Layers, 
  PlusCircle, 
  GraduationCap 
} from 'lucide-react';

export interface AreaEstudioComboboxProps {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  error?: string;
  className?: string;
}

export const AreaEstudioCombobox: React.FC<AreaEstudioComboboxProps> = ({
  value,
  onChange,
  id,
  name = 'pos_area_estudio',
  required = false,
  disabled = false,
  placeholder = 'Seleccione o busque área de estudio...',
  error,
  className = '',
}) => {
  const generatedId = useId();
  const inputId = id || generatedId;

  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [customValue, setCustomValue] = useState('');

  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const customInputRef = useRef<HTMLInputElement>(null);

  // Cerrar dropdown al hacer click fuera del componente
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Enfocar el input de búsqueda al abrir
  useEffect(() => {
    if (isOpen && searchInputRef.current && !isCustomMode) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
  }, [isOpen, isCustomMode]);

  // Enfocar input personalizado si se activa
  useEffect(() => {
    if (isCustomMode && customInputRef.current) {
      customInputRef.current.focus();
    }
  }, [isCustomMode]);

  // Filtrado de áreas de estudio agrupadas por segmento
  const filteredSegments = useMemo(() => {
    const cleanQuery = searchTerm.trim().toLowerCase();
    if (!cleanQuery) return SEGMENTOS_ESTUDIO;

    return SEGMENTOS_ESTUDIO.map((segment: SegmentoEstudio) => {
      const matchSegmentName = segment.nombre.toLowerCase().includes(cleanQuery);
      const filteredAreas = segment.areas.filter(area =>
        matchSegmentName || area.toLowerCase().includes(cleanQuery)
      );

      return {
        ...segment,
        areas: filteredAreas,
      };
    }).filter(segment => segment.areas.length > 0);
  }, [searchTerm]);

  const totalMatchingAreas = useMemo(() => {
    return filteredSegments.reduce((sum, seg) => sum + seg.areas.length, 0);
  }, [filteredSegments]);

  const currentSegment = useMemo(() => {
    return getSegmentoByArea(value);
  }, [value]);

  const handleSelectArea = (selectedArea: string) => {
    onChange(selectedArea);
    setSearchTerm('');
    setIsOpen(false);
    setIsCustomMode(false);
  };

  const handleCustomSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = customValue.trim();
    if (trimmed) {
      onChange(trimmed);
      setCustomValue('');
      setIsCustomMode(false);
      setIsOpen(false);
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
    setSearchTerm('');
    setIsCustomMode(false);
  };

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      {/* Input oculto para formularios HTML estándar */}
      <input 
        type="hidden" 
        name={name} 
        value={value || ''} 
        required={required} 
      />

      {/* Gatillador principal del Combobox */}
      <div
        id={inputId}
        role="combobox"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        tabIndex={disabled ? -1 : 0}
        onClick={() => !disabled && setIsOpen(prev => !prev)}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
            e.preventDefault();
            setIsOpen(true);
          } else if (e.key === 'Escape') {
            setIsOpen(false);
          }
        }}
        className={`w-full px-3.5 py-2.5 rounded-xl border transition-all flex items-center justify-between text-sm cursor-pointer select-none ${
          disabled ? 'opacity-60 cursor-not-allowed bg-slate-100 border-slate-200' : 'bg-republicano-light hover:border-slate-300'
        } ${
          isOpen ? 'ring-2 ring-republicano-navy border-republicano-navy bg-white shadow-xs' : 'border-slate-200'
        } ${
          error ? 'border-red-400 ring-1 ring-red-400 bg-red-50/30' : ''
        }`}
      >
        <div className="flex-1 min-w-0 pr-2">
          {value ? (
            <div className="flex items-center gap-2 truncate">
              <span className="font-semibold text-slate-800 truncate">{value}</span>
              {currentSegment && (
                <span className="hidden sm:inline-flex items-center text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-100 text-republicano-navy shrink-0">
                  {currentSegment.nombre.split(',')[0]}
                </span>
              )}
            </div>
          ) : (
            <span className="text-slate-400 text-xs sm:text-sm font-normal">
              {placeholder}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0 text-slate-400">
          {value && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              title="Limpiar selección"
              className="p-1 hover:text-slate-700 hover:bg-slate-200/60 rounded-full transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <ChevronDown 
            className={`w-4 h-4 text-slate-500 transition-transform duration-200 ${
              isOpen ? 'rotate-180 text-republicano-navy' : ''
            }`} 
          />
        </div>
      </div>

      {/* Popover / Menú Desplegable con Segmentación */}
      {isOpen && (
        <div 
          className="absolute z-50 left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100"
          style={{ minWidth: '280px' }}
        >
          {/* Barra de Búsqueda rápida */}
          {!isCustomMode ? (
            <div className="p-2.5 border-b border-slate-100 bg-slate-50/80">
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar entre las 20 áreas o macro-segmentos..."
                  className="w-full pl-9 pr-8 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800 placeholder:text-slate-400"
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setIsOpen(false);
                    } else if (e.key === 'Enter' && totalMatchingAreas === 1) {
                      const firstSeg = filteredSegments[0];
                      if (firstSeg && firstSeg.areas[0]) {
                        handleSelectArea(firstSeg.areas[0]);
                      }
                    }
                  }}
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="absolute right-2.5 p-1 text-slate-400 hover:text-slate-600 rounded-full"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Modo ingreso personalizado */
            <div className="p-3 border-b border-slate-100 bg-slate-50">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-republicano-navy flex items-center gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5 text-republicano-red" />
                  Especifique Área de Estudio
                </span>
                <button
                  type="button"
                  onClick={() => setIsCustomMode(false)}
                  className="text-[11px] text-slate-500 hover:text-republicano-navy font-semibold underline"
                >
                  Volver a la lista
                </button>
              </div>
              <form onSubmit={handleCustomSubmit} className="flex gap-2 mt-2">
                <input
                  ref={customInputRef}
                  type="text"
                  value={customValue}
                  onChange={(e) => setCustomValue(e.target.value)}
                  placeholder="Ej: Biotecnología Médica, Astrofísica..."
                  maxLength={100}
                  className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
                />
                <button
                  type="button"
                  onClick={() => handleCustomSubmit()}
                  disabled={!customValue.trim()}
                  className="px-3 py-1.5 text-xs font-bold text-white rounded-lg transition-all disabled:opacity-40"
                  style={{ backgroundColor: '#2b456d' }}
                >
                  Aplicar
                </button>
              </form>
            </div>
          )}

          {/* Lista de Segmentos y Áreas */}
          <div 
            className="max-h-64 sm:max-h-72 overflow-y-auto divide-y divide-slate-100 overscroll-contain"
            role="listbox"
          >
            {filteredSegments.length > 0 ? (
              filteredSegments.map((segment) => (
                <div key={segment.id} className="py-2">
                  {/* Encabezado del Segmento */}
                  <div className="px-3.5 py-1 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Layers className="w-3 h-3 text-republicano-blue/70" />
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 font-condensed">
                        {segment.nombre}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-semibold">
                      {segment.areas.length} {segment.areas.length === 1 ? 'área' : 'áreas'}
                    </span>
                  </div>

                  {/* Opciones dentro del Segmento */}
                  <div className="mt-1 space-y-0.5">
                    {segment.areas.map((area) => {
                      const isSelected = value === area;
                      return (
                        <button
                          key={area}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => handleSelectArea(area)}
                          className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between transition-colors group cursor-pointer ${
                            isSelected
                              ? 'bg-blue-50/90 text-republicano-navy font-bold'
                              : 'text-slate-700 hover:bg-slate-50 hover:text-republicano-navy'
                          }`}
                        >
                          <span className="truncate pr-2">{area}</span>
                          {isSelected && (
                            <Check className="w-3.5 h-3.5 text-republicano-blue shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            ) : (
              /* Sin resultados de búsqueda */
              <div className="p-4 text-center">
                <p className="text-xs text-slate-500 mb-2">
                  No se encontraron áreas predefinidas para:
                </p>
                <p className="text-xs font-bold text-slate-700 bg-slate-100 py-1 px-2 rounded-lg max-w-full truncate mb-3">
                  "{searchTerm}"
                </p>
                <button
                  type="button"
                  onClick={() => {
                    handleSelectArea(searchTerm.trim());
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-republicano-navy bg-blue-50 hover:bg-blue-100 rounded-xl transition-colors border border-blue-200"
                >
                  <PlusCircle className="w-3.5 h-3.5 text-republicano-red" />
                  <span>Usar "{searchTerm.trim()}" como área de estudio</span>
                </button>
              </div>
            )}
          </div>

          {/* Pie del Combobox: Opción para ingresar otra área */}
          {!isCustomMode && (
            <div className="p-2 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between text-xs">
              <span className="text-[11px] text-slate-400 font-medium">
                20 áreas representativas agrupadas
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsCustomMode(true);
                  setCustomValue(value || '');
                }}
                className="text-[11px] font-bold text-republicano-blue hover:text-republicano-navy hover:underline flex items-center gap-1"
              >
                <PlusCircle className="w-3 h-3 text-republicano-red" />
                <span>{OTRA_AREA_OPCION}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {error && (
        <p className="mt-1 text-xs text-red-500 font-medium">
          {error}
        </p>
      )}
    </div>
  );
};
