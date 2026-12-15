import React, { useState, useEffect } from 'react';
import { ShieldCheck, ShieldOff, ArrowLeft, CheckSquare, Square, FileText, AlertTriangle } from 'lucide-react';
import { Alert } from '../common/Alert';
import { resolveTermsConsentActionState } from '../../utils/termsConsentState';

interface TermsConsentViewProps {
  initialAccepted?: boolean;
  isSubmitting?: boolean;
  onAcceptAndContinue: () => Promise<void>;
  onRejectTerms?: () => Promise<void>;
  onCancel: () => void;
}

export const TermsConsentView: React.FC<TermsConsentViewProps> = ({
  initialAccepted = false,
  isSubmitting = false,
  onAcceptAndContinue,
  onRejectTerms,
  onCancel,
}) => {
  const [checked, setChecked] = useState<boolean>(initialAccepted);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setChecked(initialAccepted);
  }, [initialAccepted]);

  const actionState = resolveTermsConsentActionState({
    initialAccepted,
    checked,
    hasRejectHandler: Boolean(onRejectTerms),
    isSubmitting,
  });

  const handleConfirm = async () => {
    setErrorMsg(null);

    if (actionState.mode === 'reject') {
      if (!onRejectTerms) return;
      try {
        await onRejectTerms();
      } catch (err: any) {
        setErrorMsg(err.message || 'No se pudo registrar el rechazo de términos y condiciones.');
      }
      return;
    }

    if (!checked) {
      setErrorMsg('Debe marcar la casilla "Acepto Términos y Condiciones" para poder continuar y grabar sus datos personales.');
      return;
    }
    try {
      await onAcceptAndContinue();
    } catch (err: any) {
      setErrorMsg(err.message || 'No se pudo registrar la aceptación de términos y condiciones.');
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-republicano-border shadow-md overflow-hidden animate-in fade-in duration-200">
      {/* Cabecera */}
      <div
        className="px-6 py-5 sm:px-8 sm:py-6 flex items-center justify-between border-b-4 border-[#ad0e24]"
        style={{ backgroundColor: '#2b456d' }}
      >
        <div className="flex items-center gap-3.5 text-white">
          <div className="p-2.5 rounded-xl bg-white/15 border border-white/25">
            <FileText className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-black font-display tracking-wide uppercase text-white">
              CONSENTIMIENTO EXPRESO Y TÉRMINOS DE TRATAMIENTO Y ALMACENAMIENTO TEMPORAL DE DATOS PERSONALES
            </h3>
            <p className="text-xs text-blue-100 mt-0.5">
              Para guardar las modificaciones de sus Datos Personales y habilitar su ficha curricular, es requisito leer y aceptar expresamente los términos expuestos a continuación.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold font-condensed uppercase tracking-wider transition-colors cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver</span>
        </button>
      </div>

      {/* Cuerpo del documento legal en el frame central */}
      <div className="p-6 sm:p-8 space-y-6">
        {errorMsg && (
          <Alert type="error" title="Atención" message={errorMsg} />
        )}

        <div className="bg-slate-50 rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-5 text-sm text-slate-700 leading-relaxed max-h-[540px] overflow-y-auto">
          <div>
            <h4 className="font-bold text-republicano-navy text-base mb-2">
              1. Objeto y finalidad
            </h4>
            <p className="mb-2">
              El Repositorio de Talento Republicano, en adelante «Talento», es una plataforma digital destinada al registro voluntario, almacenamiento temporal y consulta autorizada de antecedentes académicos, laborales y profesionales de militantes del Partido Republicano de la Región de La Araucanía.
            </p>
            <p className="mb-2">
              Su finalidad es facilitar la identificación de capacidades técnicas y profesionales dentro de la región y evaluar eventuales coincidencias con oportunidades laborales o de servicio público, tanto en el Gobierno y organismos de la Administración del Estado como en el sector privado o en instancias partidarias.
            </p>
            <p>
              La plataforma no acredita ni certifica documentalmente los antecedentes declarados, ni garantiza procesos de selección, contratación o nombramiento.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-republicano-navy text-base mb-2">
              2. Responsable del tratamiento y administración
            </h4>
            <p className="mb-2">
              El responsable del tratamiento de los datos personales es la Directiva Regional de La Araucanía del Partido Republicano de Chile (corporación de derecho público), con domicilio en la ciudad de Temuco, Región de La Araucanía, y correo electrónico institucional <a href="mailto:araucania@partidorepublicanodechile.cl" className="text-republicano-navy font-semibold underline hover:text-[#ad0e24]">araucania@partidorepublicanodechile.cl</a>.
            </p>
            <p>
              La administración regional y el equipo técnico encargado ejercerán únicamente las funciones y atribuciones que les sean formalmente conferidas por la Directiva Regional conforme a los Estatutos del Partido.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-republicano-navy text-base mb-2">
              3. Acceso, cuentas, datos precargados y tipos de usuarios
            </h4>
            <p className="mb-2">
              La participación de los candidatos en la plataforma es estrictamente voluntaria. Cada cuenta es personal e intransferible, siendo obligación de los usuarios resguardar sus credenciales de acceso y abstenerse de acceder a información de terceros sin autorización.
            </p>
            <p className="mb-2">
              La plataforma contempla tres perfiles de usuario: Candidato, Reclutador y Administrador, cuyos permisos de acceso y operación se encuentran restringidos conforme a sus funciones autorizadas.
            </p>
            <p>
              La existencia de información identificatoria básica precargada (como nombre y RUT) tiene como único objeto validar la identidad del titular en su primer acceso y no constituye aceptación de estos términos ni autorización automática para participar en búsquedas profesionales.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-republicano-navy text-base mb-2">
              4. Responsabilidad, actualización y temporalidad del almacenamiento
            </h4>
            <p className="mb-2">
              Cada candidato podrá consultar, completar y actualizar de forma privada su ficha personal, certificaciones académicas y trayectoria laboral mediante las funciones disponibles en el sistema, siendo exclusivamente responsable de proporcionar información veraz, exacta y actualizada según su conocimiento.
            </p>
            <p className="mb-2">
              Talento no verifica documentalmente los títulos, postítulos, estudios o experiencias declaradas, y las coincidencias arrojadas por el sistema no constituyen acreditación de requisitos legales ni garantía de una oportunidad laboral.
            </p>
            <p className="mb-2">
              Los antecedentes inexactos, desactualizados o cuya vigencia resulte dudosa podrán ser objeto de revisión, rectificación o restricción cuando corresponda legalmente.
            </p>
            <p>
              Los datos curriculares se almacenarán temporalmente por un plazo de veinticuatro (24) meses contados desde su ingreso o desde la última actualización realizada por el titular, salvo que éste solicite anticipadamente su baja o revoque su autorización.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-republicano-navy text-base mb-2">
              5. Tratamiento de datos sensibles, búsquedas profesionales y comunicación a terceros
            </h4>
            <p className="mb-2">
              El candidato declara conocer que su incorporación a esta plataforma implica el tratamiento de datos vinculados a su afiliación o militancia política (dato personal de carácter sensible). La incorporación de información profesional y su utilización en búsquedas se sujetarán a las autorizaciones expresas otorgadas por el titular mediante las casillas de verificación habilitadas en la plataforma:
            </p>
            <ul className="list-disc pl-6 space-y-2 mb-2">
              <li>
                El consentimiento para registrar y mantener una ficha profesional permite al candidato gestionar sus antecedentes, pero requiere su autorización específica para ser incluido en los motores de búsqueda y coincidencias revisadas por los usuarios internos autorizados (Reclutadores y Administradores).
              </li>
              <li>
                Asimismo, mediante su autorización expresa, el candidato faculta a la Directiva Regional de La Araucanía para comunicar, compartir o proponer su ficha curricular y datos de contacto a autoridades de Gobierno, ministerios, subsecretarías, delegaciones presidenciales, gobiernos regionales, municipalidades u otras entidades públicas o privadas cuando su perfil coincida con requerimientos para proveer cargos o funciones.
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-republicano-navy text-base mb-2">
              6. Facultades y obligaciones de Reclutadores y Administradores
            </h4>
            <p className="mb-2">
              Los usuarios con perfil Reclutador y Administrador podrán acceder únicamente a los antecedentes estrictamente necesarios para cumplir sus funciones institucionales autorizadas. Deberán mantener estricta reserva y confidencialidad sobre los datos a los que accedan y abstenerse de:
            </p>
            <ul className="list-disc pl-6 space-y-1.5 mb-2">
              <li>Compartir sus credenciales de acceso.</li>
              <li>Consultar o utilizar información para fines personales o ajenos a la plataforma.</li>
              <li>Divulgar antecedentes sin autorización expresa.</li>
              <li>Extraer masivamente información o crear bases de datos paralelas.</li>
              <li>Utilizar los registros para finalidades distintas de las informadas y aprobadas.</li>
              <li>Comunicar antecedentes a terceros sin contar con la autorización correspondiente del titular.</li>
            </ul>
            <p>
              El mero acceso al módulo de Reclutamiento no constituye autorización para divulgar ni transferir datos personales fuera de los cauces institucionales.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-republicano-navy text-base mb-2">
              7. Seguridad y suspensión de acceso
            </h4>
            <p className="mb-2">
              La Directiva Regional de La Araucanía implementará las medidas técnicas y organizativas necesarias para resguardar la seguridad, integridad y confidencialidad de los datos, en conformidad con la Ley N.º 19.628 y la Ley N.º 21.719 sobre Protección de Datos Personales.
            </p>
            <p className="mb-2">
              El responsable podrá restringir o suspender preventivamente el acceso a cuentas cuando existan antecedentes fundados de utilización indebida, riesgos de seguridad o incumplimiento de estas condiciones, limitando dichas medidas a lo estrictamente necesario para proteger la plataforma y los antecedentes personales, sin impedir el ejercicio de los derechos legales del titular.
            </p>
            <p>
              Los usuarios deberán informar oportunamente cualquier acceso indebido o incidente de seguridad que detecten escribiendo a <a href="mailto:araucania@partidorepublicanodechile.cl" className="text-republicano-navy font-semibold underline hover:text-[#ad0e24]">araucania@partidorepublicanodechile.cl</a>.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-republicano-navy text-base mb-2">
              8. Derechos del titular de los datos (Candidato)
            </h4>
            <p className="mb-2">
              Cada candidato podrá acceder en todo momento a su ficha personal y curricular para consultar, modificar y actualizar los antecedentes registrados.
            </p>
            <p className="mb-2">
              Asimismo, en conformidad con la Ley N.º 19.628 y las disposiciones de la Ley N.º 21.719, el titular podrá ejercer gratuitamente sus derechos de acceso, rectificación, supresión (cancelación), oposición, bloqueo y portabilidad de sus datos personales, así como solicitar información sobre el origen, finalidad y destinatarios de los mismos.
            </p>
            <p className="mb-2">
              Estas solicitudes deberán dirigirse al correo electrónico institucional <a href="mailto:araucania@partidorepublicanodechile.cl" className="text-republicano-navy font-semibold underline hover:text-[#ad0e24]">araucania@partidorepublicanodechile.cl</a>.
            </p>
            <p>
              Estos derechos legales son irrenunciables y no pueden ser limitados mediante estas condiciones.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-republicano-navy text-base mb-2">
              9. Solicitud de baja y retiro de autorizaciones
            </h4>
            <p className="mb-2">
              El candidato podrá solicitar en cualquier momento su baja definitiva del Repositorio de Talento Republicano y revocar las autorizaciones otorgadas, sin efecto retroactivo, escribiendo al correo electrónico <a href="mailto:araucania@partidorepublicanodechile.cl" className="text-republicano-navy font-semibold underline hover:text-[#ad0e24]">araucania@partidorepublicanodechile.cl</a>.
            </p>
            <p className="mb-2">
              Recibida la solicitud, la Directiva Regional verificará razonablemente la identidad del solicitante y tramitará la eliminación, supresión o bloqueo de los antecedentes conforme a la normativa vigente.
            </p>
            <p>
              La solicitud de baja del Repositorio de Talento Republicano es de carácter estrictamente administrativo respecto de esta plataforma y no implica, bajo ninguna circunstancia, la renuncia o desafiliación al Partido Republicano de Chile.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-republicano-navy text-base mb-2">
              10. Consultas, reclamos y procesos de selección externos
            </h4>
            <p className="mb-2">
              Las consultas o reclamos relacionados con el acceso, funcionamiento, tratamiento de datos personales o eventuales usos indebidos deberán dirigirse al correo electrónico <a href="mailto:araucania@partidorepublicanodechile.cl" className="text-republicano-navy font-semibold underline hover:text-[#ad0e24]">araucania@partidorepublicanodechile.cl</a>. La Directiva Regional tramitará las solicitudes conforme a su naturaleza y dentro de los plazos legales.
            </p>
            <p>
              Cuando una oportunidad laboral o evaluación de antecedentes sea gestionada posteriormente por una repartición pública, ministerio, servicio o entidad externa, la responsabilidad por dicho procedimiento de selección y por el tratamiento posterior de los datos recabados corresponderá exclusivamente a la entidad que lo realice, sin perjuicio de las obligaciones legales propias del responsable de Talento.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-republicano-navy text-base mb-2">
              11. Aceptación, modificaciones y vigencia
            </h4>
            <p className="mb-2">
              El acceso y uso de las funcionalidades de Talento requerirá la aceptación expresa de estos Términos y Condiciones mediante el marcado de la casilla correspondiente, quedando registro digital de la versión, fecha y usuario que otorga su conformidad.
            </p>
            <p className="mb-2">
              Su aceptación general no sustituye las autorizaciones específicas requeridas en la plataforma para el almacenamiento curricular y la participación en búsquedas de reclutamiento.
            </p>
            <p className="mb-3">
              Cualquier modificación relevante a estos términos será informada oportunamente a los usuarios a través de la plataforma o de sus correos registrados. Cuando se incorporen nuevas finalidades o se modifique el alcance de las autorizaciones, se solicitará una nueva manifestación expresa de voluntad cuando legalmente corresponda.
            </p>
            <div className="pt-3 border-t border-slate-200 text-xs font-semibold text-slate-600 space-y-1">
              <p>Versión: 2.0</p>
              <p>Fecha de vigencia: Noviembre 2026</p>
            </div>
          </div>
        </div>

        {/* Aviso al revocar/rechazar términos previamente aprobados */}
        {actionState.showRejectionWarning && (
          <div className="bg-rose-50 border border-rose-300 rounded-2xl p-4 flex items-start gap-3 text-xs text-rose-900">
            <AlertTriangle className="w-5 h-5 text-republicano-red shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-republicano-red">
                Confirmación de rechazo de Términos y Condiciones
              </p>
              <p className="leading-relaxed text-rose-800">
                Al confirmar el rechazo de los términos previamente aprobados, se revocará tu
                consentimiento de uso, tu ficha dejará de ser visible en búsquedas de reclutamiento
                y no podrás grabar nuevas modificaciones en tus Datos Personales hasta volver a
                aceptarlos.
              </p>
            </div>
          </div>
        )}

        {/* Botón Check de Acepto Términos y Condiciones */}
        <div
          className={`rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border transition-colors ${
            actionState.mode === 'reject'
              ? 'bg-rose-50/70 border-rose-200'
              : 'bg-blue-50/70 border-blue-200'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setChecked(prev => !prev);
              setErrorMsg(null);
            }}
            className="flex items-center gap-3 text-left cursor-pointer group"
          >
            {checked ? (
              <CheckSquare className="w-6 h-6 text-republicano-blue shrink-0" />
            ) : (
              <Square className="w-6 h-6 text-slate-400 group-hover:text-republicano-blue shrink-0" />
            )}
            <div>
              <span className="text-sm sm:text-base font-bold text-republicano-navy">
                Acepto Términos y Condiciones
              </span>
              <p className="text-xs text-slate-600 mt-0.5">
                {initialAccepted
                  ? 'Puedes desmarcar esta casilla o pulsar "Rechazar Términos" si deseas revocar tu aprobación anterior.'
                  : 'He leído y acepto el Consentimiento Expreso y Términos de Tratamiento y Almacenamiento Temporal de Datos Personales.'}
              </p>
            </div>
          </button>

          <div className="flex flex-wrap items-center gap-2.5 justify-end shrink-0">
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-full border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold font-condensed uppercase tracking-wider transition-colors cursor-pointer"
            >
              Cancelar y Volver
            </button>

            {actionState.canInitiateRejection && (
              <button
                type="button"
                onClick={() => {
                  setChecked(false);
                  setErrorMsg(null);
                }}
                disabled={isSubmitting}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-rose-300 bg-rose-50 hover:bg-rose-100 text-republicano-red text-xs font-bold font-condensed uppercase tracking-wider transition-colors cursor-pointer"
                title="Revocar y rechazar los términos aprobados en ingresos anteriores"
              >
                <ShieldOff className="w-4 h-4" />
                <span>Rechazar Términos</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleConfirm}
              disabled={!actionState.canSubmit}
              className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-bold font-condensed uppercase tracking-wider text-white shadow-md hover:shadow-lg transition-all disabled:opacity-50 cursor-pointer ${
                actionState.mode === 'reject'
                  ? 'btn-republicano-red'
                  : 'btn-republicano-primary'
              }`}
            >
              {actionState.mode === 'reject' ? (
                <ShieldOff className="w-4 h-4 text-white" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-white" />
              )}
              <span className="text-white">{actionState.primaryButtonLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
