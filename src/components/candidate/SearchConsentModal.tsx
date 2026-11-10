import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Alert } from '../common/Alert';
import { 
  ShieldCheck, 
  CheckSquare, 
  Square, 
  Eye, 
  EyeOff, 
  AlertCircle, 
  FileCheck,
  CheckCircle2
} from 'lucide-react';

interface SearchConsentModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialAutorizo?: boolean;
  initialVeracidad?: boolean;
  isFirstTime?: boolean;
  onSaveConsent: (autorizo: boolean, veracidad: boolean) => Promise<void>;
  isSaving?: boolean;
}

export const SearchConsentModal: React.FC<SearchConsentModalProps> = ({
  isOpen,
  onClose,
  initialAutorizo = false,
  initialVeracidad = false,
  isFirstTime = false,
  onSaveConsent,
  isSaving = false,
}) => {
  const [veracidad, setVeracidad] = useState<boolean>(initialVeracidad);
  const [autorizo, setAutorizo] = useState<boolean>(initialAutorizo);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setVeracidad(initialVeracidad);
      setAutorizo(initialAutorizo);
      setErrorMsg(null);
    }
  }, [isOpen, initialAutorizo, initialVeracidad]);

  const handleConfirm = async (acceptedAutorizo: boolean, acceptedVeracidad: boolean) => {
    try {
      setErrorMsg(null);
      await onSaveConsent(acceptedAutorizo, acceptedVeracidad);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Error al guardar las autorizaciones.');
    }
  };

  const isFullyConsented = veracidad && autorizo;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Declaración de veracidad y Autorización de Búsquedas"
      maxWidth="2xl"
    >
      <div className="space-y-6 text-slate-800">
        {errorMsg && (
          <Alert type="error" title="Atención" message={errorMsg} />
        )}

        {/* Encabezado contextual */}
        <div className="bg-blue-50/80 border border-blue-200 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5">
          <div className="p-2.5 rounded-xl bg-[#2b456d] text-white shrink-0 mt-0.5">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <div className="text-xs sm:text-sm text-slate-700 leading-relaxed">
            <p className="font-bold text-republicano-navy mb-1">
              {isFirstTime
                ? 'Paso Final: Finalización de Ficha Profesional'
                : 'Gestión de Declaraciones y Autorizaciones de Ficha'}
            </p>
            <p className="text-slate-600">
              Para finalizar su ficha y definir su visibilidad en el módulo de reclutamiento, revise y confirme las siguientes declaraciones.
            </p>
          </div>
        </div>

        {/* 1. SECCIÓN: DECLARACIÓN DE VERACIDAD */}
        <div className="bg-white border-2 border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 hover:border-[#2b456d]/50 transition-colors">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <FileCheck className="w-5 h-5 text-[#2b456d]" />
            <h4 className="text-sm sm:text-base font-bold text-republicano-navy">
              1. Declaración de veracidad
            </h4>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs sm:text-sm leading-relaxed text-slate-700 italic">
            "Confirmo que los antecedentes académicos, laborales y profesionales que he ingresado o actualizado son verdaderos, exactos y vigentes según mi conocimiento. Entiendo que la plataforma no verifica ni certifica documentalmente esta información, siendo de mi exclusiva responsabilidad su acreditación posterior ante la entidad empleadora o pública respectiva."
          </div>

          <button
            type="button"
            onClick={() => setVeracidad(prev => !prev)}
            className="flex items-start gap-3 w-full text-left cursor-pointer group pt-1"
          >
            {veracidad ? (
              <CheckSquare className="w-5 h-5 text-[#2b456d] shrink-0 mt-0.5" />
            ) : (
              <Square className="w-5 h-5 text-slate-400 group-hover:text-[#2b456d] shrink-0 mt-0.5" />
            )}
            <div>
              <span className="text-xs sm:text-sm font-bold text-republicano-navy block">
                Confirmo la Declaración de veracidad de mis antecedentes
              </span>
              <span className="text-[11px] sm:text-xs text-slate-500 mt-0.5 block">
                {veracidad
                  ? 'Ha confirmado la veracidad y vigencia de la información ingresada.'
                  : 'Requisito para habilitar y validar su ficha en la plataforma.'}
              </span>
            </div>
          </button>
        </div>

        {/* 2. SECCIÓN: AUTORIZACIÓN PARA BÚSQUEDAS PROFESIONALES */}
        <div className="bg-white border-2 border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 hover:border-[#2b456d]/50 transition-colors">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <Eye className="w-5 h-5 text-[#2b456d]" />
            <h4 className="text-sm sm:text-base font-bold text-republicano-navy">
              2. Autorizo el uso de mi Información Profesional para Busquedas Profesionales
            </h4>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs sm:text-sm leading-relaxed text-slate-700 max-h-[220px] overflow-y-auto">
            <p className="font-medium text-slate-800">
              Autorizo expresamente que los antecedentes profesionales de mi ficha sean considerados en búsquedas y coincidencias realizadas por usuarios internos autorizados de Repositorio de Talento Republicano, conforme a las finalidades informadas.
            </p>

            <p className="text-slate-600 italic border-l-2 border-[#ad0e24] pl-3 py-0.5 bg-red-50/50 rounded-r">
              Comprendo que una coincidencia no implica selección ni garantiza una oportunidad laboral.
            </p>

            <p className="font-medium text-slate-800">
              Autorizo expresamente que los antecedentes personales y profesionales de mi ficha sean incluidos y considerados en búsquedas, filtros y coincidencias realizadas por los usuarios internos autorizados (Reclutadores y Administradores) del Repositorio de Talento Republicano, conforme a las finalidades informadas.
            </p>

            <p className="font-medium text-slate-800 border-t border-slate-200/80 pt-2.5">
              Autorizo expresamente para que, en caso de existir coincidencia con mi perfil, mis antecedentes curriculares y de contacto (incluida mi vinculación con esta plataforma) puedan ser comunicados, compartidos o propuestos a autoridades de Gobierno, ministerios, subsecretarías, delegaciones presidenciales, gobiernos regionales, municipalidades u otras entidades públicas o privadas que requieran proveer cargos o funciones. Comprendo que una coincidencia o remisión de antecedentes no implica selección ni garantiza una oportunidad laboral o nombramiento.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setAutorizo(prev => !prev)}
            className="flex items-start gap-3 w-full text-left cursor-pointer group pt-1"
          >
            {autorizo ? (
              <CheckSquare className="w-5 h-5 text-[#2b456d] shrink-0 mt-0.5" />
            ) : (
              <Square className="w-5 h-5 text-slate-400 group-hover:text-[#2b456d] shrink-0 mt-0.5" />
            )}
            <div>
              <span className="text-xs sm:text-sm font-bold text-republicano-navy block">
                Autorizo el uso de mi Información Profesional para Búsquedas Profesionales
              </span>
              <span className="text-[11px] sm:text-xs text-slate-500 mt-0.5 block">
                {autorizo
                  ? 'Su ficha quedará habilitada para ser visualizada en el módulo de reclutamiento.'
                  : 'Marque esta casilla para permitir ser incluido en búsquedas de reclutamiento.'}
              </span>
            </div>
          </button>
        </div>

        {/* Advertencia de no consentir */}
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p>
            <span className="font-bold">Regla de Reclutamiento:</span> Para que su perfil participe en las búsquedas internas, debe consentir ambas declaraciones. <span className="font-bold underline">De no consentir, no se visualizará en el módulo de reclutamiento</span> y sus antecedentes se conservarán de forma estrictamente privada.
          </p>
        </div>

        {/* Botones de Acción */}
        <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => handleConfirm(false, veracidad)}
            disabled={isSaving}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold font-condensed uppercase tracking-wider transition-colors cursor-pointer"
          >
            <EyeOff className="w-3.5 h-3.5 text-slate-500" />
            <span>Finalizar sin autorizar búsquedas</span>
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
              onClick={() => handleConfirm(autorizo, veracidad)}
              disabled={isSaving || !veracidad}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full text-xs font-bold font-condensed uppercase tracking-wider text-white shadow-md hover:shadow-lg transition-all disabled:opacity-50 cursor-pointer"
              style={{ backgroundColor: '#2b456d', color: '#ffffff' }}
              title={!veracidad ? 'Debe confirmar la Declaración de veracidad para finalizar' : ''}
            >
              <CheckCircle2 className="w-4 h-4 text-white" />
              <span className="text-white">
                {isSaving 
                  ? 'Guardando...' 
                  : isFullyConsented 
                    ? 'Aceptar Todo y Finalizar Ficha' 
                    : 'Guardar Declaración'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
