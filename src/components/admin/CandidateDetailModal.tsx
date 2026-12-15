import React from 'react';
import { CompleteCandidateProfile } from '../../types/curriculum.types';
import { Modal } from '../common/Modal';
import { Badge } from '../common/Badge';
import { calculateAge, formatExperienceDuration, sortExperienciasDesc, sortPostitulosDesc } from '../../utils/dateCalculator';
import { isProtectedUser, canModifyPersonalData } from '../../utils/userSecurity';
import { 
  User, 
  GraduationCap, 
  Briefcase, 
  Mail, 
  Trash2,
  Pencil,
} from 'lucide-react';

interface CandidateDetailModalProps {
  candidate: CompleteCandidateProfile | null;
  isOpen: boolean;
  onClose: () => void;
  onRequestDelete?: (candidate: CompleteCandidateProfile) => void;
  onEditPersonal?: (candidate: CompleteCandidateProfile) => void;
  hideRut?: boolean;
  hideAddress?: boolean;
}

export const CandidateDetailModal: React.FC<CandidateDetailModalProps> = ({
  candidate,
  isOpen,
  onClose,
  onRequestDelete,
  onEditPersonal,
  hideRut = false,
  hideAddress = false,
}) => {
  if (!candidate) return null;

  const dp = candidate.datosPersonales;
  const fullName = dp
    ? `${dp.nombres} ${dp.apellido_paterno} ${dp.apellido_materno || ''}`.trim()
    : candidate.username;
  const sortedPostitulos = sortPostitulosDesc(candidate.postitulos);
  const sortedExperiencias = sortExperienciasDesc(candidate.experiencias);
  const candidateAge = calculateAge(dp?.fec_nacimiento);
  const ageDisplay = candidateAge !== null ? `${candidateAge} años` : 'No informada';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Ficha Curricular Consolidada"
      maxWidth="4xl"
    >
      <div className="space-y-6">
        {/* Cabecera del Candidato */}
        <div className="bg-republicano-light border border-republicano-border rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-republicano-navy text-white font-black font-display text-xl flex items-center justify-center shadow-md border-b-2 border-republicano-red">
              {fullName.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-bold font-display text-republicano-navy">{fullName}</h3>
                <Badge variant={candidate.rol === 'Administrador' ? 'red' : candidate.rol === 'Reclutador' ? 'amber' : 'blue'}>
                  {candidate.rol}
                </Badge>
                {dp?.autorizo ? (
                  <Badge variant="green">✓ Autorizado Búsqueda</Badge>
                ) : (
                  <Badge variant="gray">No Autorizado Búsqueda</Badge>
                )}
              </div>
              <p className="text-xs text-republicano-gray flex items-center gap-3 mt-1 font-medium">
                {!hideRut && (
                  <>
                    <span className="font-mono font-bold text-republicano-navy">
                      RUN: {dp?.rut || 'Sin registrar'}
                    </span>
                    <span>•</span>
                  </>
                )}
                <span className="flex items-center gap-1">
                  <Mail className="w-3 h-3" /> {candidate.user_email}
                </span>
              </p>
            </div>
          </div>

          <div className="text-right sm:border-l sm:border-slate-300 sm:pl-4">
            <span className="text-[11px] font-condensed font-bold uppercase tracking-wider text-slate-400 block">
              Experiencia Total
            </span>
            <span className="text-2xl font-black font-display text-republicano-navy">
              {candidate.totalExperienciaAnos || 0} años
            </span>
          </div>
        </div>

        {/* 1. ANTECEDENTES PERSONALES */}
        <div>
          <div className="flex items-center justify-between mb-3 gap-3">
            <h4 className="text-xs font-bold font-condensed text-republicano-navy uppercase tracking-wider flex items-center gap-2">
              <User className="w-4 h-4 text-republicano-red" />
              <span>1. Datos Personales</span>
            </h4>
            {canModifyPersonalData(candidate) && onEditPersonal && (
              <button
                type="button"
                onClick={() => onEditPersonal(candidate)}
                className="btn-republicano-secondary inline-flex items-center gap-1.5 px-3 py-1 font-bold font-condensed uppercase tracking-wider text-[11px] rounded-full transition-all cursor-pointer hover:border-republicano-navy hover:text-republicano-navy"
                title="Modificar Datos Personales del Candidato"
              >
                <Pencil className="w-3.5 h-3.5 text-slate-500" />
                <span>Modificar Datos</span>
              </button>
            )}
            <div className="h-px bg-slate-200 flex-1"></div>
          </div>

          {dp ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-white border border-slate-200 rounded-2xl p-4 text-xs">
              <div>
                <span className="text-slate-400 block font-medium">Nacionalidad</span>
                <span className="font-semibold text-slate-800 mt-0.5 block">{dp.nacionalidad}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-medium">Género</span>
                <span className="font-semibold text-slate-800 mt-0.5 block">{dp.genero || 'No informado'}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-medium">Edad</span>
                <span className="font-semibold text-slate-800 mt-0.5 block">{ageDisplay}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-medium">Teléfono Celular</span>
                <span className="font-semibold text-slate-800 mt-0.5 block">{dp.numero_cel || 'No informado'}</span>
              </div>
              <div className={hideAddress ? 'sm:col-span-2' : ''}>
                <span className="text-slate-400 block font-medium">País / Región</span>
                <span className="font-semibold text-slate-800 mt-0.5 block">{dp.pais} / {dp.region}</span>
              </div>
              <div className={hideAddress ? 'sm:col-span-2' : ''}>
                <span className="text-slate-400 block font-medium">Comuna / Ciudad</span>
                <span className="font-semibold text-slate-800 mt-0.5 block">{dp.comuna} {dp.ciudad ? `(${dp.ciudad})` : ''}</span>
              </div>
              {!hideAddress && (
                <div className="sm:col-span-2">
                  <span className="text-slate-400 block font-medium">Dirección Particular</span>
                  <span className="font-semibold text-slate-800 mt-0.5 block">{dp.direccion || 'No informada'}</span>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic bg-slate-50 p-4 rounded-xl border border-dashed border-slate-200">
              El usuario aún no ha completado el formulario de datos personales.
            </p>
          )}
        </div>

        {/* 2. TÍTULOS Y POSTÍTULOS */}
        <div>
          <h4 className="text-xs font-bold font-condensed text-republicano-navy uppercase tracking-wider mb-3 flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-republicano-blue" />
            <span>2. Títulos y Postítulos ({sortedPostitulos.length})</span>
            <div className="h-px bg-slate-200 flex-1"></div>
          </h4>

          {sortedPostitulos.length === 0 ? (
            <p className="text-xs text-slate-400 italic bg-slate-50 p-4 rounded-xl border border-dashed border-slate-200">
              Sin registros de títulos ni postítulos acreditados.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {sortedPostitulos.map((pos, idx) => (
                <div key={pos.id || idx} className="border border-slate-200 rounded-xl p-4 bg-white shadow-xs">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge variant="blue" size="sm">
                        {pos.pos_tipo_postitulo}
                      </Badge>
                      <Badge
                        variant={
                          (pos.pos_estado || 'Titulado') === 'Titulado'
                            ? 'green'
                            : pos.pos_estado === 'Egresado'
                              ? 'amber'
                              : 'gray'
                        }
                        size="sm"
                      >
                        {pos.pos_estado || 'Titulado'}
                        {pos.pos_anio && (pos.pos_estado || 'Titulado') !== 'En Curso'
                          ? ` (${pos.pos_anio})`
                          : ''}
                      </Badge>
                    </div>
                    <span className="text-[11px] text-slate-400">{pos.pos_pais}</span>
                  </div>
                  <h5 className="font-bold text-slate-900 text-sm font-display">{pos.pos_titulo}</h5>
                  <p className="text-xs text-slate-600 font-medium mt-1">{pos.pos_institucion}</p>
                  <div className="flex items-center gap-2 mt-2 text-[11px] text-slate-500 font-medium">
                    <span className="bg-republicano-light text-republicano-navy px-2 py-0.5 rounded font-semibold">Área: {pos.pos_area_estudio}</span>
                    {pos.pos_horas && <span>{pos.pos_horas} hrs</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 3. EXPERIENCIA LABORAL */}
        <div>
          <h4 className="text-xs font-bold font-condensed text-republicano-navy uppercase tracking-wider mb-3 flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-republicano-red" />
            <span>3. Experiencia Laboral ({sortedExperiencias.length})</span>
            <div className="h-px bg-slate-200 flex-1"></div>
          </h4>

          {sortedExperiencias.length === 0 ? (
            <p className="text-xs text-slate-400 italic bg-slate-50 p-4 rounded-xl border border-dashed border-slate-200">
              Sin registros de experiencia laboral añadidos.
            </p>
          ) : (
            <div className="space-y-3">
              {sortedExperiencias.map((exp, idx) => {
                const duration = formatExperienceDuration(exp.exp_inicio, exp.exp_fin);
                return (
                  <div key={exp.id || idx} className="border border-slate-200 rounded-xl p-4 bg-white shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold text-sm text-slate-900 font-display">{exp.exp_cargo}</span>
                        <Badge variant="gray" size="sm">{exp.exp_rel_laboral}</Badge>
                      </div>
                      <p className="text-xs font-semibold text-slate-700">{exp.exp_empresa}</p>
                      <div className="flex items-center gap-2 mt-1.5 text-[11px] text-slate-500">
                        <span className="bg-republicano-light text-republicano-navy px-2 py-0.5 rounded font-semibold">Área: {exp.exp_area_trabajo}</span>
                        <span className="bg-republicano-light text-republicano-navy px-2 py-0.5 rounded font-semibold">Rubro: {exp.exp_rubro}</span>
                        {exp.exp_personas_cargo && exp.exp_personas_cargo > 0 ? (
                          <span>{exp.exp_personas_cargo} a cargo</span>
                        ) : null}
                      </div>
                      {exp.exp_descripcion && (
                        <p className="text-xs text-slate-600 mt-2 italic bg-slate-50 p-2 rounded-lg border border-slate-100">
                          "{exp.exp_descripcion}"
                        </p>
                      )}
                    </div>

                    <div className="text-right sm:border-l sm:border-slate-100 sm:pl-4">
                      <span className="text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy block">{duration}</span>
                      <span className="text-[11px] text-slate-400 block mt-0.5 font-medium">
                        {exp.exp_inicio} - {exp.exp_fin}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Pie de modal */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
          <div>
            {onRequestDelete && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequestDelete(candidate);
                }}
                disabled={isProtectedUser(candidate)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 font-bold font-condensed uppercase tracking-wider text-xs rounded-full transition-all shadow-xs ${
                  isProtectedUser(candidate)
                    ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed opacity-60'
                    : 'btn-republicano-red cursor-pointer hover:shadow-md'
                }`}
                title={
                  isProtectedUser(candidate)
                    ? 'Cuenta protegida: el usuario blanger no puede ser eliminado'
                    : `Eliminar datos completos de ${candidate.username}`
                }
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Eliminar Datos Completos</span>
              </button>
            )}
          </div>
          <button
            onClick={onClose}
            className="btn-republicano-secondary px-6 py-2 font-bold font-condensed uppercase tracking-wider text-xs rounded-full transition-colors cursor-pointer"
          >
            Cerrar Ficha
          </button>
        </div>
      </div>
    </Modal>
  );
};
