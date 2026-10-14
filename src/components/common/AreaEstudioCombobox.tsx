import React, { useState, useEffect } from 'react';
import { 
  SEGMENTOS_ESTUDIO, 
  AREAS_ESTUDIO_20, 
  OTRA_AREA_OPCION, 
  getSegmentoByArea 
} from '../../constants/studyAreas';
import { Layers, Edit3 } from 'lucide-react';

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
  id = 'pos_area_estudio',
  name = 'pos_area_estudio',
  required = false,
  disabled = false,
  placeholder = 'Seleccione Área de Estudio...',
  error,
  className = '',
}) => {
  // Determina si el valor actual es "Otra Área" o un texto libre personalizado
  const isPredefined = value ? AREAS_ESTUDIO_20.includes(value) : false;
  const isOtherSelected = value === OTRA_AREA_OPCION;
  const isCustomText = Boolean(value && !isPredefined && !isOtherSelected);

  const [showCustomInput, setShowCustomInput] = useState(isOtherSelected || isCustomText);
  const [customText, setCustomText] = useState(isCustomText ? value : '');

  useEffect(() => {
    if (isCustomText) {
      setShowCustomInput(true);
      setCustomText(value);
    } else if (isOtherSelected) {
      setShowCustomInput(true);
    } else {
      setShowCustomInput(false);
    }
  }, [value, isCustomText, isOtherSelected]);

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = e.target.value;
    if (selected === OTRA_AREA_OPCION) {
      setShowCustomInput(true);
      onChange(customText.trim() ? customText.trim() : OTRA_AREA_OPCION);
    } else {
      setShowCustomInput(false);
      onChange(selected);
    }
  };

  const handleCustomTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const text = e.target.value;
    setCustomText(text);
    onChange(text.trim() ? text : OTRA_AREA_OPCION);
  };

  // Obtiene el macro-segmento correspondiente al área seleccionada
  const activeSegment = getSegmentoByArea(value);

  // Valor que debe marcarse en el <select>
  const selectValue = isPredefined 
    ? value 
    : (showCustomInput ? OTRA_AREA_OPCION : (value || ''));

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Combobox nativo con optgroups por segmento */}
      <div className="relative">
        <select
          id={id}
          name={name}
          value={selectValue}
          onChange={handleSelectChange}
          disabled={disabled}
          required={required && !showCustomInput}
          className={`w-full px-3.5 py-2.5 rounded-xl border bg-republicano-light text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800 transition-all font-medium ${
            error ? 'border-red-400 ring-1 ring-red-400 bg-red-50/30' : 'border-slate-200'
          } ${disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
        >
          <option value="" disabled>
            {placeholder}
          </option>

          {/* Renderizado de las 20 áreas segmentadas en sus 6 macro-categorías */}
          {SEGMENTOS_ESTUDIO.map((segment) => (
            <optgroup 
              key={segment.id} 
              label={`📁 ${segment.nombre.toUpperCase()}`}
            >
              {segment.areas.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </optgroup>
          ))}

          {/* Opción para texto libre personalizado */}
          <optgroup label="⚙️ OTRA ÁREA">
            <option value={OTRA_AREA_OPCION}>
              Otra Área de Estudio (Especifique texto libre)
            </option>
          </optgroup>

          {/* Soporte para valores históricos que no coincidan con las 20 áreas predefinidas */}
          {value && !isPredefined && !isOtherSelected && (
            <optgroup label="📋 VALOR REGISTRADO">
              <option value={value}>{value}</option>
            </optgroup>
          )}
        </select>
      </div>

      {/* Input condicional para cuando se selecciona "Otra Área" */}
      {showCustomInput && (
        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 animate-in fade-in duration-200">
          <label 
            htmlFor={`${id}_custom`}
            className="block text-[11px] font-bold uppercase tracking-wider text-republicano-navy flex items-center gap-1.5"
          >
            <Edit3 className="w-3.5 h-3.5 text-republicano-red" />
            Especifique el Nombre del Área de Estudio:
          </label>
          <input
            id={`${id}_custom`}
            type="text"
            value={customText}
            onChange={handleCustomTextChange}
            placeholder="Ej: Biotecnología Médica, Astrofísica, Bioquímica..."
            maxLength={100}
            required={required}
            className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800 placeholder:text-slate-400"
          />
        </div>
      )}

      {/* Indicador de Segmento Asignado */}
      {activeSegment && !showCustomInput && (
        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-semibold pt-0.5">
          <Layers className="w-3.5 h-3.5 text-republicano-blue/70" />
          <span>Macro-segmento:</span>
          <span className="text-republicano-navy bg-blue-100/70 px-2 py-0.5 rounded-md font-bold">
            {activeSegment.nombre}
          </span>
        </div>
      )}

      {error && (
        <p className="text-xs text-red-500 font-medium">
          {error}
        </p>
      )}
    </div>
  );
};
