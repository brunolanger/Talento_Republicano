import React, { useState, useEffect } from 'react';
import { CompleteCandidateProfile, DatosPersonales } from '../../types/curriculum.types';
import { Modal } from '../common/Modal';
import { validateRun, formatRunInput } from '../../utils/runValidator';
import { 
  REGIONES_CHILE, 
  NACIONALIDADES, 
  GENEROS, 
  PAISES_MUNDO, 
  COMUNAS_POR_REGION 
} from '../../constants/catalogs';
import { 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  AlertCircle, 
  Save, 
  CheckCircle2,
  ShieldAlert
} from 'lucide-react';
import { canModifyPersonalData } from '../../utils/userSecurity';

interface EditPersonalDataModalProps {
  candidate: CompleteCandidateProfile | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (candidate: CompleteCandidateProfile, updatedData: Partial<DatosPersonales>) => Promise<void>;
}

export const EditPersonalDataModal: React.FC<EditPersonalDataModalProps> = ({
  candidate,
  isOpen,
  onClose,
  onSave,
}) => {
  const [formData, setFormData] = useState<Partial<DatosPersonales>>({
    rut: '',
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
    email: '',
    email_2: '',
    numero_cel: '',
    fono_fijo: '',
  });

  const [runError, setRunError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (candidate) {
      const dp = candidate.datosPersonales;
      const initialRut = dp?.rut || candidate.user_rut || '';
      const initialEmail = dp?.email || candidate.user_email || '';

      setFormData({
        rut: initialRut,
        nombres: dp?.nombres || '',
        apellido_paterno: dp?.apellido_paterno || '',
        apellido_materno: dp?.apellido_materno || '',
        fec_nacimiento: dp?.fec_nacimiento || '',
        nacionalidad: dp?.nacionalidad || 'Chilena',
        genero: dp?.genero || 'Masculino',
        pais: dp?.pais || 'Chile',
        region: dp?.region || 'La Araucanía',
        comuna: dp?.comuna || '',
        ciudad: dp?.ciudad || dp?.comuna || '',
        direccion: dp?.direccion || '',
        email: initialEmail,
        email_2: dp?.email_2 || '',
        numero_cel: dp?.numero_cel || '',
        fono_fijo: dp?.fono_fijo || '',
      });

      setRunError(null);
      setFormError(null);
    }
  }, [candidate, isOpen]);

  if (!candidate) return null;

  const isEditable = canModifyPersonalData(candidate);

  const handleRutChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const formatted = formatRunInput(raw);
    setFormData(prev => ({ ...prev, rut: formatted }));

    if (!formatted) {
      setRunError('El RUN es obligatorio');
      return;
    }

    const check = validateRun(formatted);
    if (!check.isValid && formatted.length >= 8) {
      setRunError(check.error || 'Dígito verificador inválido');
    } else {
      setRunError(null);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    if (name === 'region') {
      const comunas = COMUNAS_POR_REGION[value] || [];
      const primera = comunas[0] || '';
      setFormData(prev => ({
        ...prev,
        region: value,
        comuna: primera,
        ciudad: primera,
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!isEditable) {
      setFormError('No tiene permisos para modificar este perfil de usuario.');
      return;
    }

    if (!formData.nombres?.trim() || !formData.apellido_paterno?.trim()) {
      setFormError('Nombres y Apellido Paterno son campos obligatorios.');
      return;
    }

    const effectiveRut = formData.rut || candidate.user_rut || '';
    const runCheck = validateRun(effectiveRut);
    if (!runCheck.isValid) {
      setFormError(runCheck.error || 'El RUN ingresado no es válido.');
      return;
    }

    if (formData.email && !formData.email.includes('@')) {
      setFormError('Debe ingresar un Correo Electrónico válido.');
      return;
    }

    if (
      formData.email &&
      formData.email_2 &&
      formData.email.trim().toLowerCase() !== formData.email_2.trim().toLowerCase()
    ) {
      setFormError('Los correos electrónicos ingresados no coinciden.');
      return;
    }

    try {
      setIsSubmitting(true);
      await onSave(candidate, {
        ...formData,
        rut: runCheck.cleanRun,
        autorizo: candidate.datosPersonales?.autorizo,
      });
      onClose();
    } catch (err: any) {
      console.error('Error al actualizar datos personales:', err);
      setFormError(err.message || 'Ocurrió un error al guardar los cambios.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const comunasDeRegion = formData.region && COMUNAS_POR_REGION[formData.region]
    ? COMUNAS_POR_REGION[formData.region]
    : [];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Modificar Datos Personales"
      maxWidth="2xl"
    >
      {!isEditable ? (
        <div className="p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">
            Acción Restringida
          </h3>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            No es posible modificar los datos personales de este perfil.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-republicano-secondary px-6 py-2 text-xs font-bold rounded-full cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {formError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{formError}</span>
            </div>
          )}

          {/* Subtítulo informativo */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-republicano-navy">Usuario:</span>
              <span className="font-mono bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-800">
                {candidate.username}
              </span>
              <span className="text-slate-400">•</span>
              <span className="text-slate-600">Rol: <strong>{candidate.rol}</strong></span>
            </div>
            <span className="text-[11px] text-slate-500">
              ID: {candidate.user_id.slice(0, 8)}...
            </span>
          </div>

          {/* 1. IDENTIFICACIÓN */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy flex items-center gap-1.5 border-b border-slate-100 pb-1">
              <User className="w-3.5 h-3.5 text-republicano-red" />
              <span>1. Identificación Personal</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold font-condensed uppercase tracking-wider text-slate-700 mb-1">
                  RUN / RUT <span className="text-republicano-red">*</span>
                </label>
                <input
                  type="text"
                  name="rut"
                  value={formData.rut || ''}
                  onChange={handleRutChange}
                  placeholder="Ej: 12345678-9"
                  maxLength={12}
                  className={`w-full px-3 py-2 rounded-xl border text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-republicano-navy ${
                    runError ? 'border-red-300 bg-red-50 text-red-900' : 'border-slate-200 bg-white text-slate-800'
                  }`}
                  required
                />
                {runError && (
                  <span className="text-[10px] text-red-600 mt-1 block">{runError}</span>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold font-condensed uppercase tracking-wider text-slate-700 mb-1">
                  Nombres <span className="text-republicano-red">*</span>
                </label>
                <input
                  type="text"
                  name="nombres"
                  value={formData.nombres || ''}
                  onChange={handleInputChange}
                  placeholder="Ej: Cristian Alexis"
                  maxLength={60}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold font-condensed uppercase tracking-wider text-slate-700 mb-1">
                  Apellido Paterno <span className="text-republicano-red">*</span>
                </label>
                <input
                  type="text"
                  name="apellido_paterno"
                  value={formData.apellido_paterno || ''}
                  onChange={handleInputChange}
                  placeholder="Ej: Chavez"
                  maxLength={50}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold font-condensed uppercase tracking-wider text-slate-700 mb-1">
                  Apellido Materno
                </label>
                <input
                  type="text"
                  name="apellido_materno"
                  value={formData.apellido_materno || ''}
                  onChange={handleInputChange}
                  placeholder="Ej: Illanes"
                  maxLength={50}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold font-condensed uppercase tracking-wider text-slate-700 mb-1">
                  Fecha de Nacimiento
                </label>
                <input
                  type="date"
                  name="fec_nacimiento"
                  value={formData.fec_nacimiento || ''}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold font-condensed uppercase tracking-wider text-slate-700 mb-1">
                  Género
                </label>
                <select
                  name="genero"
                  value={formData.genero || 'Masculino'}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
                >
                  {GENEROS.map(g => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 2. CONTACTO */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy flex items-center gap-1.5 border-b border-slate-100 pb-1">
              <Mail className="w-3.5 h-3.5 text-republicano-red" />
              <span>2. Datos de Contacto</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold font-condensed uppercase tracking-wider text-slate-700 mb-1">
                  Correo Electrónico <span className="text-republicano-red">*</span>
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email || ''}
                  onChange={handleInputChange}
                  placeholder="candidato@correo.cl"
                  maxLength={100}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold font-condensed uppercase tracking-wider text-slate-700 mb-1">
                  Correo Secundario / Confirmación
                </label>
                <input
                  type="email"
                  name="email_2"
                  value={formData.email_2 || ''}
                  onChange={handleInputChange}
                  placeholder="candidato@correo.cl"
                  maxLength={100}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold font-condensed uppercase tracking-wider text-slate-700 mb-1">
                  Teléfono Celular
                </label>
                <input
                  type="tel"
                  name="numero_cel"
                  value={formData.numero_cel || ''}
                  onChange={handleInputChange}
                  placeholder="+56 9 1234 5678"
                  maxLength={20}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold font-condensed uppercase tracking-wider text-slate-700 mb-1">
                  Teléfono Fijo
                </label>
                <input
                  type="tel"
                  name="fono_fijo"
                  value={formData.fono_fijo || ''}
                  onChange={handleInputChange}
                  placeholder="+56 45 2123456"
                  maxLength={20}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
                />
              </div>
            </div>
          </div>

          {/* 3. RESIDENCIA Y UBICACIÓN */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy flex items-center gap-1.5 border-b border-slate-100 pb-1">
              <MapPin className="w-3.5 h-3.5 text-republicano-red" />
              <span>3. Residencia y Ubicación</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold font-condensed uppercase tracking-wider text-slate-700 mb-1">
                  Nacionalidad
                </label>
                <select
                  name="nacionalidad"
                  value={formData.nacionalidad || 'Chilena'}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
                >
                  {NACIONALIDADES.map(n => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold font-condensed uppercase tracking-wider text-slate-700 mb-1">
                  País
                </label>
                <select
                  name="pais"
                  value={formData.pais || 'Chile'}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
                >
                  {PAISES_MUNDO.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold font-condensed uppercase tracking-wider text-slate-700 mb-1">
                  Región
                </label>
                <select
                  name="region"
                  value={formData.region || 'La Araucanía'}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
                >
                  {REGIONES_CHILE.map(r => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold font-condensed uppercase tracking-wider text-slate-700 mb-1">
                  Comuna
                </label>
                <select
                  name="comuna"
                  value={formData.comuna || ''}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
                >
                  <option value="">Seleccione Comuna</option>
                  {comunasDeRegion.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold font-condensed uppercase tracking-wider text-slate-700 mb-1">
                  Ciudad
                </label>
                <input
                  type="text"
                  name="ciudad"
                  value={formData.ciudad || ''}
                  onChange={handleInputChange}
                  placeholder="Ej: Temuco"
                  maxLength={50}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold font-condensed uppercase tracking-wider text-slate-700 mb-1">
                  Dirección
                </label>
                <input
                  type="text"
                  name="direccion"
                  value={formData.direccion || ''}
                  onChange={handleInputChange}
                  placeholder="Ej: Av. Alemania 0123"
                  maxLength={100}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
                />
              </div>
            </div>
          </div>

          {/* BOTONES DE ACCIÓN */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="btn-republicano-secondary px-5 py-2 font-semibold text-xs rounded-full cursor-pointer disabled:opacity-50"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-republicano-primary px-6 py-2.5 font-bold font-condensed uppercase tracking-wider text-xs rounded-full shadow-sm hover:shadow-md transition-all disabled:opacity-50 cursor-pointer inline-flex items-center gap-2"
              style={{ backgroundColor: '#2b456d', color: '#ffffff' }}
            >
              <Save className="w-3.5 h-3.5 text-white" />
              <span className="text-white">
                {isSubmitting ? 'Guardando Cambios...' : 'Guardar Datos Personales'}
              </span>
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};
