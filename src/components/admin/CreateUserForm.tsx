import React, { useState } from 'react';
import { CreateAdminUserPayload } from '../../services/adminService';
import { UserRole } from '../../types/auth.types';
import { formatRunInput, validateRun } from '../../utils/runValidator';
import { Alert } from '../common/Alert';
import {
  UserPlus,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Mail,
  User,
  Shield,
} from 'lucide-react';

interface CreateUserFormProps {
  onSubmit: (payload: CreateAdminUserPayload) => Promise<void>;
  onCancel: () => void;
  isSubmitting: boolean;
}

export const CreateUserForm: React.FC<CreateUserFormProps> = ({
  onSubmit,
  onCancel,
  isSubmitting,
}) => {
  const [rut, setRut] = useState<string>('');
  const [nombres, setNombres] = useState<string>('');
  const [apellidoPaterno, setApellidoPaterno] = useState<string>('');
  const [apellidoMaterno, setApellidoMaterno] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [rol, setRol] = useState<UserRole>('Usuario');

  const [runError, setRunError] = useState<string | null>(null);
  const [runValid, setRunValid] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleRutChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatRunInput(e.target.value);
    setRut(formatted);
    setFormError(null);

    if (!formatted) {
      setRunError(null);
      setRunValid(false);
      return;
    }

    const check = validateRun(formatted);
    if (check.isValid) {
      setRunValid(true);
      setRunError(null);
    } else {
      setRunValid(false);
      if (formatted.length >= 8) {
        setRunError(check.error || 'Dígito verificador inválido');
      } else {
        setRunError(null);
      }
    }
  };

  const generatedPassword = email.trim() ? email.trim().toUpperCase() : '';

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const check = validateRun(rut);
    if (!check.isValid) {
      setRunError(check.error || 'El RUT ingresado no es válido');
      setFormError(check.error || 'Por favor ingrese un RUT chileno válido.');
      return;
    }

    if (!nombres.trim() || !apellidoPaterno.trim() || !email.trim()) {
      setFormError('Por favor complete todos los campos obligatorios (RUT, Nombres, Apellido Paterno y Correo Electrónico).');
      return;
    }

    if (!email.includes('@')) {
      setFormError('Por favor ingrese un Correo Electrónico válido.');
      return;
    }

    try {
      await onSubmit({
        rut: check.cleanRun,
        nombres: nombres.trim(),
        apellido_paterno: apellidoPaterno.trim(),
        apellido_materno: apellidoMaterno.trim(),
        email: email.trim(),
        rol,
      });
    } catch (err: any) {
      setFormError(err.message || 'No se pudo registrar el nuevo usuario.');
    }
  };

  return (
    <div className="bg-white border border-republicano-border rounded-3xl shadow-md overflow-hidden animate-in fade-in duration-200">
      {/* Cabecera */}
      <div
        className="px-6 py-5 sm:px-8 sm:py-6 flex items-center justify-between border-b-4 border-orange-500"
        style={{ backgroundColor: '#2b456d' }}
      >
        <div className="flex items-center gap-3.5 text-white">
          <div className="p-2.5 rounded-xl bg-orange-500 text-white shadow-sm">
            <UserPlus className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-lg sm:text-xl font-black font-display tracking-wide uppercase text-white">
              Ingresar Nuevo Usuario
            </h3>
            <p className="text-xs text-blue-100 mt-0.5">
              Registro rápido de postulante en el listado general con generación automática de contraseña.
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
          <span>Volver al Listado</span>
        </button>
      </div>

      {/* Formulario */}
      <form onSubmit={handleFormSubmit} className="p-6 sm:p-8 space-y-6">
        {formError && (
          <Alert type="error" title="Error de Validación" message={formError} />
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* RUT */}
          <div>
            <label className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5">
              RUT (sin puntos con guion) <span className="text-republicano-red">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                value={rut}
                onChange={handleRutChange}
                placeholder="Ej: 12345678-9"
                maxLength={10}
                disabled={isSubmitting}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono tracking-wider transition-all focus:outline-none focus:ring-2 ${
                  runValid
                    ? 'border-emerald-300 bg-emerald-50/40 focus:ring-emerald-500 text-slate-900'
                    : runError
                      ? 'border-rose-300 bg-rose-50/40 focus:ring-rose-500 text-rose-900'
                      : 'border-slate-200 bg-republicano-light focus:bg-white focus:ring-republicano-navy text-slate-900'
                }`}
                required
              />
              <span className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                {runValid ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : runError ? (
                  <AlertCircle className="w-4 h-4 text-rose-600" />
                ) : null}
              </span>
            </div>
            {runError && (
              <p className="text-[11px] font-medium text-rose-600 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> {runError}
              </p>
            )}
            {runValid && (
              <p className="text-[11px] font-medium text-emerald-600 mt-1 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> RUT válido
              </p>
            )}
          </div>

          {/* Nombres */}
          <div>
            <label className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5">
              Nombres <span className="text-republicano-red">*</span>
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
                <User className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={nombres}
                onChange={e => {
                  setNombres(e.target.value);
                  setFormError(null);
                }}
                placeholder="Ej: Juan Andrés"
                maxLength={100}
                disabled={isSubmitting}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light focus:bg-white focus:outline-none focus:ring-2 focus:ring-republicano-navy text-sm text-slate-900"
                required
              />
            </div>
          </div>

          {/* Apellido Paterno */}
          <div>
            <label className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5">
              Apellido Paterno <span className="text-republicano-red">*</span>
            </label>
            <input
              type="text"
              value={apellidoPaterno}
              onChange={e => {
                setApellidoPaterno(e.target.value);
                setFormError(null);
              }}
              placeholder="Ej: González"
              maxLength={50}
              disabled={isSubmitting}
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
              value={apellidoMaterno}
              onChange={e => {
                setApellidoMaterno(e.target.value);
                setFormError(null);
              }}
              placeholder="Ej: Rojas"
              maxLength={50}
              disabled={isSubmitting}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light focus:bg-white focus:outline-none focus:ring-2 focus:ring-republicano-navy text-sm text-slate-900"
            />
          </div>

          {/* Correo Electrónico */}
          <div>
            <label className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5">
              Correo Electrónico <span className="text-republicano-red">*</span>
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
                <Mail className="w-4 h-4" />
              </span>
              <input
                type="email"
                value={email}
                onChange={e => {
                  setEmail(e.target.value);
                  setFormError(null);
                }}
                placeholder="usuario@correo.cl"
                maxLength={100}
                disabled={isSubmitting}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light focus:bg-white focus:outline-none focus:ring-2 focus:ring-republicano-navy text-sm text-slate-900"
                required
              />
            </div>
          </div>

          {/* Rol del Usuario */}
          <div>
            <label className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5">
              Rol Asignado <span className="text-republicano-red">*</span>
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
                <Shield className="w-4 h-4" />
              </span>
              <select
                value={rol}
                onChange={e => setRol(e.target.value as UserRole)}
                disabled={isSubmitting}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-republicano-light focus:bg-white focus:outline-none focus:ring-2 focus:ring-republicano-navy text-sm text-slate-900 font-semibold cursor-pointer"
              >
                <option value="Usuario">Usuario (Candidato)</option>
                <option value="Reclutador">Reclutador (Acceso a Reclutamiento)</option>
                <option value="Administrador">Administrador (Control Total)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Vista previa de Contraseña Automática */}
        <div className="bg-orange-50/80 border border-orange-200 rounded-2xl p-4 flex items-start sm:items-center gap-3.5">
          <div className="p-2 rounded-xl bg-orange-500/15 text-orange-700 shrink-0">
            <KeyRound className="w-5 h-5" />
          </div>
          <div className="text-xs text-slate-700">
            <span className="font-bold text-republicano-navy block">
              Contraseña Inicial Generada Automáticamente:
            </span>
            <p className="mt-0.5">
              Corresponderá inicialmente al correo electrónico ingresado en mayúsculas:{' '}
              <span className="font-mono font-bold text-orange-800 bg-white px-2 py-0.5 rounded border border-orange-200">
                {generatedPassword || 'CORREO@EJEMPLO.CL'}
              </span>
            </p>
          </div>
        </div>

        {/* Botones de Acción */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="px-6 py-2.5 rounded-full border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold font-condensed uppercase tracking-wider transition-colors cursor-pointer"
          >
            Cancelar
          </button>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-7 py-2.5 rounded-full text-xs font-bold font-condensed uppercase tracking-wider text-white shadow-md hover:shadow-lg transition-all disabled:opacity-50 cursor-pointer"
            style={{ backgroundColor: '#ea580c', color: '#ffffff' }}
          >
            <UserPlus className="w-4 h-4 text-white" />
            <span className="text-white">
              {isSubmitting ? 'Guardando Usuario...' : 'Guardar Nuevo Usuario'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
