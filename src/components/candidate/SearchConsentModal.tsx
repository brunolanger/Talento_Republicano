import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Alert } from '../common/Alert';
import { ShieldCheck, CheckSquare, Square, Eye, EyeOff, AlertCircle } from 'lucide-react';

interface SearchConsentModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialAutorizo?: boolean;
  isFirstTime?: boolean;
  onSaveConsent: (autorizo: boolean) => Promise<void>;
  isSaving?: boolean;
}

export const SearchConsentModal: React.FC<SearchConsentModalProps> = ({
  isOpen,
  onClose,
  initialAutorizo = false,
  isFirstTime = false,
  onSaveConsent,
  isSaving = false,
}) => {
  const [autorizo, setAutorizo] = useState<boolean>(initialAutorizo);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setAutorizo(initialAutorizo);
      setErrorMsg(null);
    }
  }, [isOpen, initialAutorizo]);

  const handleConfirm = async (accepted: boolean) => {
    try {
      setErrorMsg(null);
      await onSaveConsent(accepted);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Error al guardar la autorización.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Autorizo el uso de mi Información Profesional para Busquedas Profesionales"
      maxWidth="2xl"
    >
      <div className="space-y-6 text-slate-800">
        {errorMsg && (
          <Alert type="error" title="Atención" message={errorMsg} />
        )}

        {/* Encabezado contextual */}
        <div className="bg-blue-50/80 border border-blue-200 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5">
          <div className="p-2 rounded-xl bg-[#2b456d] text-white shrink-0 mt-0.5">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <div className="text-xs sm:text-sm text-slate-700 leading-relaxed">
            <p className="font-bold text-republicano-navy mb-1">
              {isFirstTime
                ? 'Paso Final: Finalización de Ficha Profesional'
                : 'Gestión de Autorización para Búsquedas Profesionales'}
            </p>
            <p className="text-slate-600">
              Para definir si su ficha curricular participará en los procesos internos de búsqueda del equipo de reclutamiento, revise los siguientes términos de autorización.
            </p>
          </div>
        </div>

        {/* Texto legal exacto */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 text-xs sm:text-sm leading-relaxed text-slate-700">
          <p className="font-medium text-slate-800">
            Autorizo expresamente que los antecedentes profesionales de mi ficha sean considerados en búsquedas y coincidencias realizadas por usuarios internos autorizados de Repositorio de Talento Republicano, conforme a las finalidades informadas.
          </p>

          <p className="text-slate-600 italic border-l-2 border-[#ad0e24] pl-3 py-0.5 bg-red-50/50 rounded-r">
            Comprendo que una coincidencia no implica selección ni garantiza una oportunidad laboral.
          </p>

          <p className="font-medium text-slate-800">
            Autorizo expresamente que los antecedentes personales y profesionales de mi ficha sean incluidos y considerados en búsquedas, filtros y coincidencias realizadas por los usuarios internos autorizados (Reclutadores y Administradores) del Repositorio de Talento Republicano, conforme a las finalidades informadas.
          </p>

          <p className="font-medium text-slate-800 border-t border-slate-200/80 pt-3">
            Autorizo expresamente para que, en caso de existir coincidencia con mi perfil, mis antecedentes curriculares y de contacto (incluida mi vinculación con esta plataforma) puedan ser comunicados, compartidos o propuestos a autoridades de Gobierno, ministerios, subsecretarías, delegaciones presidenciales, gobiernos regionales, municipalidades u otras entidades públicas o privadas que requieran proveer cargos o funciones. Comprendo que una coincidencia o remisión de antecedentes no implica selección ni garantiza una oportunidad laboral o nombramiento.
          </p>
        </div>

        {/* Advertencia de no consentir */}
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p>
            <span className="font-bold">Importante:</span> De no consentir esta autorización, su perfil <span className="font-bold underline">no se visualizará en el módulo de reclutamiento</span> y sus antecedentes curriculares permanecerán exclusivamente para su consulta y actualización privada.
          </p>
        </div>

        {/* Selector de Aceptación */}
        <div className="bg-white border-2 border-slate-200 rounded-2xl p-4 sm:p-5 hover:border-[#2b456d] transition-colors">
          <button
            type="button"
            onClick={() => setAutorizo(prev => !prev)}
            className="flex items-start gap-3 w-full text-left cursor-pointer group"
          >
            {autorizo ? (
              <CheckSquare className="w-6 h-6 text-[#2b456d] shrink-0 mt-0.5" />
            ) : (
              <Square className="w-6 h-6 text-slate-400 group-hover:text-[#2b456d] shrink-0 mt-0.5" />
            )}
            <div>
              <span className="text-sm font-bold text-republicano-navy block">
                Autorizo el uso de mi Información Profesional para Búsquedas Profesionales
              </span>
              <span className="text-xs text-slate-600 mt-1 block">
                {autorizo
                  ? 'Su ficha quedará habilitada y visible en el módulo de reclutamiento.'
                  : 'Marque esta casilla para autorizar la inclusión de su perfil en búsquedas de reclutamiento.'}
              </span>
            </div>
          </button>
        </div>

        {/* Botones de Acción */}
        <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => handleConfirm(false)}
            disabled={isSaving}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold font-condensed uppercase tracking-wider transition-colors cursor-pointer"
          >
            <EyeOff className="w-3.5 h-3.5 text-slate-500" />
            <span>No autorizar búsquedas</span>
          </button>

          <div className="w-full sm:w-auto flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2.5 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-bold font-condensed uppercase tracking-wider transition-colors cursor-pointer"
            >
              Cancelar
            </button>

            <button
              type="button"
              onClick={() => handleConfirm(autorizo)}
              disabled={isSaving || !autorizo}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full text-xs font-bold font-condensed uppercase tracking-wider text-white shadow-md hover:shadow-lg transition-all disabled:opacity-50 cursor-pointer"
              style={{ backgroundColor: '#2b456d', color: '#ffffff' }}
            >
              <Eye className="w-4 h-4 text-white" />
              <span className="text-white">
                {isSaving ? 'Guardando...' : 'Aceptar y Autorizar Búsquedas'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
