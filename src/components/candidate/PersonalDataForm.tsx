import React, { useState, useEffect } from 'react';
import { DatosPersonales } from '../../types/curriculum.types';
import { validateRun, formatRunInput } from '../../utils/runValidator';
import { 
  REGIONES_CHILE, 
  NACIONALIDADES, 
  GENEROS,
  PAISES_MUNDO,
  COMUNAS_POR_REGION,
  TODAS_COMUNAS_CHILE
} from '../../constants/catalogs';
import { 
  CheckCircle2, 
  AlertCircle, 
  Save, 
  User, 
  Lock,
  CheckSquare,
  Square,
  FileText
} from 'lucide-react';
import { Alert } from '../common/Alert';
import { useAuth } from '../../context/AuthContext';
import { TermsConsentView } from './TermsConsentView';

interface PersonalDataFormProps {
  initialData: DatosPersonales | null;
  defaultRut?: string;
  defaultEmail?: string;
  onSave: (data: Partial<DatosPersonales>) => Promise<void>;
  onTermsRejected?: () => void;
  isSaving: boolean;
}

function normalizeGenero(raw?: string | null): string {
  if (!raw) return 'Masculino';
  const upper = raw.trim().toUpperCase();
  if (upper === 'FEMENINO') return 'Femenino';
  if (upper === 'MASCULINO') return 'Masculino';
  return raw;
}

export const PersonalDataForm: React.FC<PersonalDataFormProps> = ({
  initialData,
  defaultRut,
  defaultEmail,
  onSave,
  onTermsRejected,
  isSaving,
}) => {
  const { user, acceptTerms, rejectTerms } = useAuth();
  const [formData, setFormData] = useState<Partial<DatosPersonales>>({
    rut: defaultRut || '',
    nombres: '',
    apellido_paterno: '',
    apellido_materno: '',
    fec_nacimiento: '',
    nacionalidad: 'Chilena',
    genero: 'Masculino',
    pais: 'Chile',
    region: 'La Araucanía',
    comuna: '',
    ciudad: '',
    direccion: '',
    email: defaultEmail || '',
    email_2: '',
    password: '',
    numero_cel: '',
  });

  const [runError, setRunError] = useState<string | null>(null);
  const [runValid, setRunValid] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showTermsInCentralFrame, setShowTermsInCentralFrame] = useState<boolean>(false);
  const [pendingSavePayload, setPendingSavePayload] = useState<Partial<DatosPersonales> | null>(null);
  const [processingTerms, setProcessingTerms] = useState<boolean>(false);

  const hasAcceptedTerms = Boolean(user?.acepta);

  useEffect(() => {
    if (initialData) {
      const resolvedRut = initialData.rut || defaultRut || '';
      const resolvedEmail = initialData.email ?? defaultEmail ?? '';
      setFormData({
        ...initialData,
        rut: resolvedRut,
        nombres: initialData.nombres || '',
        apellido_paterno: initialData.apellido_paterno || '',
        apellido_materno: initialData.apellido_materno || '',
        fec_nacimiento: initialData.fec_nacimiento || '',
        nacionalidad: initialData.nacionalidad || 'Chilena',
        genero: normalizeGenero(initialData.genero),
        pais: initialData.pais || 'Chile',
        region: initialData.region || 'La Araucanía',
        comuna: initialData.comuna || '',
        ciudad: initialData.ciudad || initialData.comuna || '',
        direccion: initialData.direccion || '',
        numero_cel: initialData.numero_cel || '',
        email: resolvedEmail,
        email_2: initialData.email_2 || '',
      });
      if (resolvedRut) {
        const check = validateRun(resolvedRut);
        setRunValid(check.isValid);
      }
    } else if (defaultRut || defaultEmail) {
      setFormData(prev => ({
        ...prev,
        rut: prev.rut || defaultRut || '',
        email: prev.email || defaultEmail || '',
        email_2: '',
      }));
      if (defaultRut) {
        const check = validateRun(defaultRut);
        setRunValid(check.isValid);
      }
    }
  }, [initialData, defaultRut, defaultEmail]);

  const handleRutChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value;
    const formatted = formatRunInput(rawVal);
    
    setFormData(prev => ({ ...prev, rut: formatted }));

    if (!formatted) {
      setRunError(null);
      setRunValid(false);
      return;
    }

    const validation = validateRun(formatted);
    if (validation.isValid) {
      setRunValid(true);
      setRunError(null);
    } else {
      setRunValid(false);
      if (formatted.length >= 8) {
        setRunError(validation.error || 'Dígito verificador inválido');
      } else {
        setRunError(null);
      }
    }
  };

  const comunasDeRegion = formData.region && COMUNAS_POR_REGION[formData.region] 
    ? COMUNAS_POR_REGION[formData.region] 
    : [];

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    if (name === 'region') {
      const nuevasComunas = COMUNAS_POR_REGION[value] || [];
      const primera = nuevasComunas[0] || '';
      setFormData(prev => ({ 
        ...prev, 
        region: value,
        comuna: primera,
        ciudad: primera
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMessage(null);
    setErrorMessage(null);

    const effectiveRut = formData.rut || defaultRut || initialData?.rut || '';
    const runValidation = validateRun(effectiveRut);
    const cleanRut = runValidation.isValid
      ? runValidation.cleanRun
      : formatRunInput(effectiveRut.trim()).toUpperCase();

    if (!cleanRut) {
      setRunError(runValidation.error || 'RUN chileno inválido');
      setErrorMessage('Por favor ingrese un RUN chileno válido');
      return;
    }

    if (!formData.nombres?.trim() || !formData.apellido_paterno?.trim()) {
      setErrorMessage('Nombres y Apellido Paterno son obligatorios');
      return;
    }

    if (!formData.email?.trim()) {
      setErrorMessage('El correo electrónico de contacto es obligatorio');
      return;
    }

    if (!formData.email_2?.trim()) {
      setErrorMessage('Debe confirmar su correo electrónico ingresándolo manualmente en la casilla de confirmación');
      return;
    }

    if (
      formData.email.trim().toLowerCase() !== formData.email_2.trim().toLowerCase()
    ) {
      setErrorMessage('Los correos electrónicos de contacto no coinciden. Por favor verifique la confirmación.');
      return;
    }

    const payloadToSave: Partial<DatosPersonales> = {
      ...formData,
      rut: cleanRut,
    };

    // Si aún no se han aceptado los Términos y Condiciones en perfiles_usuarios.acepta,
    // desplegar la cláusula en el frame central las veces que sea necesario antes de grabar
    if (!hasAcceptedTerms) {
      setPendingSavePayload(payloadToSave);
      setShowTermsInCentralFrame(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    try {
      await onSave(payloadToSave);
      setSuccessMessage('Datos personales guardados exitosamente');
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Error al guardar los datos');
    }
  };

  const handleAcceptTermsAndContinue = async () => {
    setProcessingTerms(true);
    setErrorMessage(null);
    try {
      await acceptTerms();
      if (pendingSavePayload) {
        await onSave(pendingSavePayload);
        setPendingSavePayload(null);
        setSuccessMessage('Términos aceptados y datos personales guardados exitosamente');
        setTimeout(() => setSuccessMessage(null), 4500);
      } else {
        setSuccessMessage('Términos y Condiciones aceptados exitosamente');
        setTimeout(() => setSuccessMessage(null), 4000);
      }
      setShowTermsInCentralFrame(false);
    } finally {
      setProcessingTerms(false);
    }
  };

  const handleRejectTerms = async () => {
    setProcessingTerms(true);
    setErrorMessage(null);
    try {
      await rejectTerms();
      setPendingSavePayload(null);
      if (onTermsRejected) {
        onTermsRejected();
      }
      setShowTermsInCentralFrame(false);
      setSuccessMessage(
        'Has rechazado y revocado los Términos y Condiciones de uso. Tu ficha quedó en modo privado y fuera de las búsquedas de reclutamiento.'
      );
      setTimeout(() => setSuccessMessage(null), 6000);
    } finally {
      setProcessingTerms(false);
    }
  };

  // El RUT siempre está bloqueado al RUT del usuario autenticado
  const isRutLocked = Boolean(initialData?.rut || defaultRut);

  if (showTermsInCentralFrame) {
    return (
      <TermsConsentView
        initialAccepted={hasAcceptedTerms}
        isSubmitting={processingTerms || isSaving}
        onAcceptAndContinue={handleAcceptTermsAndContinue}
        onRejectTerms={handleRejectTerms}
        onCancel={() => {
          setShowTermsInCentralFrame(false);
          setPendingSavePayload(null);
          if (!hasAcceptedTerms) {
            setErrorMessage('Para guardar modificaciones en sus Datos Personales debe aceptar los Términos y Condiciones.');
          }
        }}
      />
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-republicano-border shadow-sm p-6 sm:p-8 space-y-8">
      {/* Encabezado */}
      <div className="border-b border-slate-100 pb-5 flex items-center justify-between">
        <div>
          <h3 className="text-xl font-black font-display text-republicano-navy flex items-center gap-2">
            <User className="w-5 h-5 text-republicano-red" />
            1. Antecedentes Personales
          </h3>
          <p className="text-xs text-republicano-gray mt-1">
            Información personal exclusiva de tu cuenta. Puedes revisar y modificar tus antecedentes aquí.
          </p>
        </div>
      </div>

      {successMessage && (
        <Alert type="success" title="Operación Exitosa" message={successMessage} />
      )}
      {errorMessage && (
        <Alert type="error" title="Error de Validación" message={errorMessage} />
      )}

      {/* SECCIÓN IDENTIFICACIÓN CIVIL */}
      <div>
        <h4 className="text-xs font-bold font-condensed text-republicano-navy uppercase tracking-wider mb-4 flex items-center gap-2">
          <span>Identificación y RUN</span>
          <div className="h-px bg-slate-200 flex-1"></div>
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* RUN */}
          <div>
            <label className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5">
              RUN (sin puntos con guion) <span className="text-republicano-red">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                name="rut"
                value={formData.rut || ''}
                onChange={handleRutChange}
                disabled={isRutLocked}
                placeholder="Ej: 12345678-9"
                maxLength={10}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono tracking-wider transition-all focus:outline-none focus:ring-2 ${
                  isRutLocked
                    ? 'bg-slate-100 text-slate-600 border-slate-200 cursor-not-allowed'
                    : runValid
                    ? 'border-emerald-300 bg-emerald-50/40 focus:ring-emerald-500 text-slate-900'
                    : runError
                    ? 'border-rose-300 bg-rose-50/40 focus:ring-rose-500 text-rose-900'
                    : 'border-slate-200 bg-republicano-light focus:ring-republicano-navy text-slate-900'
                }`}
                required
              />
              <span className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                {isRutLocked ? (
                  <Lock className="w-4 h-4 text-slate-400" />
                ) : runValid ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : runError ? (
                  <AlertCircle className="w-4 h-4 text-rose-600" />
                ) : null}
              </span>
            </div>
            {isRutLocked && (
              <p className="text-[11px] text-slate-400 mt-1">
                El RUN está asociado de manera exclusiva e inmutable a tu cuenta.
              </p>
            )}
            {runError && !isRutLocked && (
              <p className="text-[11px] font-medium text-rose-600 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> {runError}
              </p>
            )}
            {runValid && !isRutLocked && (
              <p className="text-[11px] font-medium text-emerald-600 mt-1 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> RUN verificado con Módulo 11
              </p>
            )}
          </div>

          {/* Nombres */}
          <div className="md:col-span-2">
            <label className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5">
              Nombres Completos <span className="text-republicano-red">*</span>
            </label>
            <input
              type="text"
              name="nombres"
              value={formData.nombres || ''}
              onChange={handleInputChange}
              placeholder="Ej: Gonzalo Andrés"
              maxLength={100}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light focus:bg-white focus:outline-none focus:ring-2 focus:ring-republicano-navy text-sm text-slate-900"
              required
            />
          </div>

          {/* Apellido Paterno */}
          <div>
            <label className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5">
              Apellido Paterno <span className="text-republicano-red">*</span>
            </label>
            <input
              type="text"
              name="apellido_paterno"
              value={formData.apellido_paterno || ''}
              onChange={handleInputChange}
              placeholder="Ej: Pérez"
              maxLength={50}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light focus:bg-white focus:outline-none focus:ring-2 focus:ring-republicano-navy text-sm text-slate-900"
              required
            />
          </div>

          {/* Apellido Materno */}
          <div>
            <label className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5">
              Apellido Materno
            </label>
            <input
              type="text"
              name="apellido_materno"
              value={formData.apellido_materno || ''}
              onChange={handleInputChange}
              placeholder="Ej: Lagos"
              maxLength={50}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light focus:bg-white focus:outline-none focus:ring-2 focus:ring-republicano-navy text-sm text-slate-900"
            />
          </div>

          {/* Fecha Nacimiento */}
          <div>
            <label className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5">
              Fecha de Nacimiento
            </label>
            <input
              type="date"
              name="fec_nacimiento"
              value={formData.fec_nacimiento || ''}
              onChange={handleInputChange}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light focus:bg-white focus:outline-none focus:ring-2 focus:ring-republicano-navy text-sm text-slate-900"
            />
          </div>

          {/* Nacionalidad */}
          <div>
            <label className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5">
              Nacionalidad
            </label>
            <select
              name="nacionalidad"
              value={formData.nacionalidad || 'Chilena'}
              onChange={handleInputChange}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light focus:bg-white focus:outline-none focus:ring-2 focus:ring-republicano-navy text-sm text-slate-900"
            >
              {NACIONALIDADES.map(n => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>

          {/* Género */}
          <div>
            <label className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5">
              Género
            </label>
            <select
              name="genero"
              value={formData.genero || 'Masculino'}
              onChange={handleInputChange}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light focus:bg-white focus:outline-none focus:ring-2 focus:ring-republicano-navy text-sm text-slate-900"
            >
              {GENEROS.map(g => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* SECCIÓN DOMICILIO Y CONTACTO */}
      <div>
        <h4 className="text-xs font-bold font-condensed text-republicano-navy uppercase tracking-wider mb-4 flex items-center gap-2">
          <span>Residencia y Contacto</span>
          <div className="h-px bg-slate-200 flex-1"></div>
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* País de Residencia */}
          <div>
            <label className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5">
              País de Residencia
            </label>
            <select
              name="pais"
              value={formData.pais || 'Chile'}
              onChange={handleInputChange}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light focus:bg-white focus:outline-none focus:ring-2 focus:ring-republicano-navy text-sm text-slate-900 cursor-pointer"
            >
              {PAISES_MUNDO.map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>

          {/* Región */}
          <div>
            <label className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5">
              Región
            </label>
            <select
              name="region"
              value={formData.region || 'La Araucanía'}
              onChange={handleInputChange}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light focus:bg-white focus:outline-none focus:ring-2 focus:ring-republicano-navy text-sm text-slate-900 cursor-pointer"
            >
              {REGIONES_CHILE.map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          {/* Comuna */}
          <div>
            <label className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5">
              Comuna
            </label>
            <select
              name="comuna"
              value={formData.comuna || ''}
              onChange={handleInputChange}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light focus:bg-white focus:outline-none focus:ring-2 focus:ring-republicano-navy text-sm text-slate-900 cursor-pointer"
            >
              <option value="">Seleccione Comuna</option>
              {formData.comuna && !comunasDeRegion.includes(formData.comuna) && !TODAS_COMUNAS_CHILE.includes(formData.comuna) && (
                <option value={formData.comuna}>{formData.comuna}</option>
              )}
              {comunasDeRegion.length > 0 && (
                <optgroup label={`Comunas de ${formData.region || 'la Región'}`}>
                  {comunasDeRegion.map(c => (
                    <option key={`com-reg-${c}`} value={c}>{c}</option>
                  ))}
                </optgroup>
              )}
              <optgroup label="Todas las Comunas de Chile">
                {TODAS_COMUNAS_CHILE.map(c => (
                  <option key={`com-all-${c}`} value={c}>{c}</option>
                ))}
              </optgroup>
            </select>
          </div>

          {/* Ciudad */}
          <div>
            <label className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5">
              Ciudad
            </label>
            <select
              name="ciudad"
              value={formData.ciudad || ''}
              onChange={handleInputChange}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light focus:bg-white focus:outline-none focus:ring-2 focus:ring-republicano-navy text-sm text-slate-900 cursor-pointer"
            >
              <option value="">Seleccione Ciudad / Comuna</option>
              {formData.ciudad && !comunasDeRegion.includes(formData.ciudad) && !TODAS_COMUNAS_CHILE.includes(formData.ciudad) && (
                <option value={formData.ciudad}>{formData.ciudad}</option>
              )}
              {comunasDeRegion.length > 0 && (
                <optgroup label={`Ciudades de ${formData.region || 'la Región'}`}>
                  {comunasDeRegion.map(c => (
                    <option key={`ciu-reg-${c}`} value={c}>{c}</option>
                  ))}
                </optgroup>
              )}
              <optgroup label="Todas las Comunas de Chile">
                {TODAS_COMUNAS_CHILE.map(c => (
                  <option key={`ciu-all-${c}`} value={c}>{c}</option>
                ))}
              </optgroup>
            </select>
          </div>

          {/* Dirección */}
          <div className="md:col-span-2">
            <label className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5">
              Dirección
            </label>
            <input
              type="text"
              name="direccion"
              value={formData.direccion || ''}
              onChange={handleInputChange}
              placeholder="Calle, número, depto / casa"
              maxLength={150}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light focus:bg-white focus:outline-none focus:ring-2 focus:ring-republicano-navy text-sm text-slate-900"
            />
          </div>

          {/* Teléfono Celular */}
          <div>
            <label className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5">
              Teléfono Celular
            </label>
            <input
              type="tel"
              name="numero_cel"
              value={formData.numero_cel || ''}
              onChange={handleInputChange}
              placeholder="+56 9 1234 5678"
              maxLength={20}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light focus:bg-white focus:outline-none focus:ring-2 focus:ring-republicano-navy text-sm text-slate-900"
            />
          </div>

          {/* Correo Electrónico de Contacto */}
          <div>
            <label className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5">
              Correo Electrónico de Contacto
            </label>
            <input
              type="email"
              name="email"
              value={formData.email || ''}
              onChange={handleInputChange}
              placeholder="candidato@correo.cl"
              maxLength={100}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light focus:bg-white focus:outline-none focus:ring-2 focus:ring-republicano-navy text-sm text-slate-900"
            />
          </div>

          {/* Confirmar Correo Electrónico */}
          <div>
            <label className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5">
              Confirmar Correo Electrónico <span className="text-republicano-red">*</span>
            </label>
            <input
              type="email"
              name="email_2"
              value={formData.email_2 || ''}
              onChange={handleInputChange}
              placeholder="Reingrese su correo manualmente"
              maxLength={100}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light focus:bg-white focus:outline-none focus:ring-2 focus:ring-republicano-navy text-sm text-slate-900"
              required
            />
          </div>
        </div>
      </div>

      {/* Botón Check Acepto Términos y Condiciones y Botón de Guardar */}
      <div className="pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3">
          <button
            type="button"
            onClick={() => {
              setPendingSavePayload(null);
              setShowTermsInCentralFrame(true);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 text-left cursor-pointer group"
          >
            {hasAcceptedTerms ? (
              <CheckSquare className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <Square className="w-5 h-5 text-slate-400 group-hover:text-[#2b456d] shrink-0" />
            )}
            <span className="text-xs sm:text-sm font-bold text-republicano-navy group-hover:underline">
              Acepto Términos y Condiciones
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPendingSavePayload(null);
              setShowTermsInCentralFrame(true);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-1 text-[11px] font-bold font-condensed uppercase tracking-wider text-[#2b456d] hover:text-[#ad0e24] transition-colors cursor-pointer ml-1"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{hasAcceptedTerms ? '(Ver / Rechazar cláusula)' : '(Ver cláusula)'}</span>
          </button>
        </div>

        <button
          type="submit"
          disabled={isSaving}
          className="btn-republicano-primary inline-flex items-center justify-center gap-2 px-7 py-3 font-bold font-condensed uppercase tracking-wider text-sm rounded-full shadow-md hover:shadow-lg disabled:opacity-50 cursor-pointer"
          style={{ backgroundColor: '#2b456d', color: '#ffffff' }}
        >
          <Save className="w-4 h-4 text-white" />
          <span className="text-white">{isSaving ? 'Guardando Antecedentes...' : 'Guardar Datos Personales'}</span>
        </button>
      </div>
    </form>
  );
};
