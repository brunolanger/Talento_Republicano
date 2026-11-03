import React, { useState } from 'react';
import { ShieldCheck, ArrowLeft, CheckSquare, Square, FileText } from 'lucide-react';
import { Alert } from '../common/Alert';

interface TermsConsentViewProps {
  initialAccepted?: boolean;
  isSubmitting?: boolean;
  onAcceptAndContinue: () => Promise<void>;
  onCancel: () => void;
}

export const TermsConsentView: React.FC<TermsConsentViewProps> = ({
  initialAccepted = false,
  isSubmitting = false,
  onAcceptAndContinue,
  onCancel,
}) => {
  const [checked, setChecked] = useState<boolean>(initialAccepted);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleConfirm = async () => {
    setErrorMsg(null);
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
              CONSENTIMIENTO Y CLÁUSULA DE ALMACENAMIENTO TEMPORAL DE DATOS PERSONALES
            </h3>
            <p className="text-xs text-blue-100 mt-0.5">
              Para guardar las modificaciones de sus Datos Personales, es requisito leer y aceptar los términos expuestos a continuación.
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
              El Repositorio de Talento Republicano, en adelante «Talento», es una plataforma digital destinada al registro voluntario y consulta autorizada de antecedentes profesionales de militantes del Partido Republicano de la Región de La Araucanía.
            </p>
            <p className="mb-2">
              Su finalidad es facilitar la identificación de capacidades profesionales y eventuales coincidencias con oportunidades laborales.
            </p>
            <p>
              La plataforma no acredita documentalmente los antecedentes declarados ni garantiza procesos de selección, contratación o nombramiento.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-republicano-navy text-base mb-2">
              2. Responsable y administración
            </h4>
            <p className="mb-2">
              El responsable del tratamiento de datos personales será [DENOMINACIÓN LEGAL EXACTA DEL RESPONSABLE], con domicilio en [DOMICILIO] y correo institucional [CORREO].
            </p>
            <p>
              La administración regional ejercerá únicamente las funciones y atribuciones que le sean formalmente conferidas.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-republicano-navy text-base mb-2">
              3. Acceso, cuentas y tipos de usuarios
            </h4>
            <p className="mb-2">
              La participación de los candidatos es voluntaria.
            </p>
            <p className="mb-2">
              Cada cuenta será personal e intransferible. Los usuarios deberán resguardar sus credenciales y abstenerse de acceder a información de terceros sin autorización.
            </p>
            <p className="mb-2">
              La plataforma contempla tres perfiles: Candidato, Reclutador y Administrador, cuyos permisos se establecerán conforme a sus funciones autorizadas.
            </p>
            <p>
              La existencia de información precargada no constituye aceptación de estos términos ni autorización para participar en búsquedas profesionales.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-republicano-navy text-base mb-2">
              4. Responsabilidad y actualización de antecedentes
            </h4>
            <p className="mb-2">
              Cada candidato podrá consultar, completar y actualizar su ficha personal y curricular mediante las funciones disponibles.
            </p>
            <p className="mb-2">
              Será responsable de proporcionar información veraz y actualizada según su conocimiento.
            </p>
            <p className="mb-2">
              Talento no verifica documentalmente los títulos, estudios o experiencias declaradas. Las coincidencias profesionales no constituyen acreditación de requisitos ni garantía de una oportunidad laboral.
            </p>
            <p>
              Los antecedentes incorrectos, desactualizados o cuya vigencia resulte dudosa podrán ser objeto de revisión, rectificación o restricción cuando corresponda legalmente.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-republicano-navy text-base mb-2">
              5. Participación en búsquedas profesionales
            </h4>
            <p className="mb-2">
              La incorporación de información profesional y su utilización en búsquedas se sujetarán a las autorizaciones o fundamentos jurídicos aplicables.
            </p>
            <p className="mb-2">
              El consentimiento para conservar una ficha profesional no implica automáticamente autorización para incluirla en resultados de reclutamiento.
            </p>
            <p>
              La comunicación de antecedentes a destinatarios externos requerirá un fundamento jurídico propio y, cuando corresponda, consentimiento específico.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-republicano-navy text-base mb-2">
              6. Facultades y obligaciones de reclutadores y administradores
            </h4>
            <p className="mb-2">
              Los usuarios Reclutador y Administrador podrán acceder únicamente a los antecedentes necesarios para cumplir sus funciones autorizadas.
            </p>
            <p className="mb-2">
              Deberán mantener la confidencialidad de los datos y abstenerse de:
            </p>
            <ul className="list-disc pl-6 space-y-1.5 mb-2">
              <li>Compartir credenciales.</li>
              <li>Consultar información para fines personales.</li>
              <li>Divulgar antecedentes sin autorización.</li>
              <li>Extraer masivamente información o crear bases paralelas.</li>
              <li>Utilizar los registros para finalidades distintas de las informadas.</li>
              <li>Comunicar antecedentes a terceros sin fundamento suficiente.</li>
            </ul>
            <p>
              El acceso al módulo Reclutamiento no constituye autorización para compartir datos.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-republicano-navy text-base mb-2">
              7. Seguridad y suspensión de acceso
            </h4>
            <p className="mb-2">
              El responsable podrá restringir o suspender el acceso a cuentas cuando existan antecedentes fundados de utilización indebida, riesgos de seguridad o incumplimientos de estas condiciones.
            </p>
            <p className="mb-2">
              Las medidas deberán limitarse a lo necesario para proteger la plataforma y los antecedentes personales, sin impedir el ejercicio de los derechos legales del titular.
            </p>
            <p>
              Los usuarios deberán informar oportunamente los accesos indebidos o incidentes que detecten mediante los canales institucionales disponibles.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-republicano-navy text-base mb-2">
              8. Derechos del candidato
            </h4>
            <p className="mb-2">
              Cada candidato podrá acceder a su ficha personal y curricular para consultar y actualizar los antecedentes registrados.
            </p>
            <p className="mb-2">
              Asimismo, podrá solicitar información sobre el origen, finalidad y destinatarios de sus datos personales, y requerir su rectificación, cancelación o bloqueo cuando legalmente corresponda.
            </p>
            <p className="mb-2">
              Estas solicitudes deberán dirigirse a [CORREO INSTITUCIONAL].
            </p>
            <p>
              El ejercicio de estos derechos se regirá por la Ley N.º 19.628 y demás normativa aplicable, sin que puedan ser renunciados mediante estas condiciones.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-republicano-navy text-base mb-2">
              9. Solicitud de baja y retiro de autorizaciones
            </h4>
            <p className="mb-2">
              El candidato podrá solicitar su baja del Repositorio de Talento Republicano y revocar las autorizaciones otorgadas, conforme a la normativa vigente, escribiendo a [CORREO INSTITUCIONAL].
            </p>
            <p className="mb-2">
              Recibida la solicitud, el responsable verificará razonablemente la identidad del solicitante y tramitará la eliminación, restricción o conservación de los antecedentes según el fundamento jurídico correspondiente.
            </p>
            <p>
              La baja del Repositorio de Talento Republicano no implica desafiliación del Partido Republicano.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-republicano-navy text-base mb-2">
              10. Consultas y reclamos
            </h4>
            <p className="mb-2">
              Las consultas relacionadas con el acceso, funcionamiento, tratamiento de datos personales o eventuales usos indebidos deberán dirigirse a [CORREO INSTITUCIONAL].
            </p>
            <p className="mb-2">
              El responsable tramitará las solicitudes conforme a su naturaleza y a la normativa aplicable.
            </p>
            <p>
              Cuando una oportunidad laboral sea gestionada por una entidad externa, la responsabilidad por su respectivo procedimiento de selección corresponderá a quien lo realice, sin perjuicio de las obligaciones legales propias del responsable de Talento.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-republicano-navy text-base mb-2">
              11. Aceptación, modificaciones y vigencia
            </h4>
            <p className="mb-2">
              El acceso a las funciones de Talento requerirá la aceptación expresa de estos Términos y Condiciones.
            </p>
            <p className="mb-2">
              Su aceptación no sustituye las autorizaciones específicas necesarias para determinados tratamientos de datos personales.
            </p>
            <p className="mb-3">
              Los cambios relevantes serán informados a los usuarios. Cuando se incorporen nuevas finalidades o se modifique el alcance de las autorizaciones, se solicitará una nueva manifestación de voluntad cuando legalmente corresponda.
            </p>
            <div className="pt-3 border-t border-slate-200 text-xs font-semibold text-slate-600 space-y-1">
              <p>Versión: [NÚMERO]</p>
              <p>Fecha de vigencia: [FECHA]</p>
            </div>
          </div>
        </div>

        {/* Botón Check de Acepto Términos y Condiciones */}
        <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              setChecked(prev => !prev);
              setErrorMsg(null);
            }}
            className="flex items-center gap-3 text-left cursor-pointer group"
          >
            {checked ? (
              <CheckSquare className="w-6 h-6 text-[#2b456d] shrink-0" />
            ) : (
              <Square className="w-6 h-6 text-slate-400 group-hover:text-[#2b456d] shrink-0" />
            )}
            <div>
              <span className="text-sm sm:text-base font-bold text-republicano-navy">
                Acepto Términos y Condiciones
              </span>
              <p className="text-xs text-slate-600 mt-0.5">
                He leído y acepto el Consentimiento y Cláusula de Almacenamiento Temporal de Datos Personales.
              </p>
            </div>
          </button>

          <div className="flex items-center gap-3 justify-end shrink-0">
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-full border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold font-condensed uppercase tracking-wider transition-colors cursor-pointer"
            >
              Cancelar y Volver
            </button>

            <button
              type="button"
              onClick={handleConfirm}
              disabled={isSubmitting || !checked}
              className="btn-republicano-primary inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-bold font-condensed uppercase tracking-wider text-white shadow-md hover:shadow-lg transition-all disabled:opacity-50 cursor-pointer"
              style={{ backgroundColor: '#2b456d', color: '#ffffff' }}
            >
              <ShieldCheck className="w-4 h-4 text-white" />
              <span className="text-white">
                {isSubmitting ? 'Procesando y Guardando...' : 'Aceptar y Continuar'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
