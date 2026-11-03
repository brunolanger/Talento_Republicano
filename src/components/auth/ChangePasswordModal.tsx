import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { KeyRound, Eye, EyeOff, CheckCircle2, AlertCircle, Lock, ArrowLeft } from 'lucide-react';

interface ChangePasswordFormProps {
  onClose: () => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordFormProps> = ({
  onClose,
}) => {
  const { user, changePassword } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setErrorMsg('Todos los campos son obligatorios');
      return;
    }

    if (newPassword.trim() !== confirmPassword.trim()) {
      setErrorMsg('La nueva contraseña y su confirmación no coinciden');
      return;
    }

    if (newPassword.trim().length < 4) {
      setErrorMsg('La nueva contraseña debe tener al menos 4 caracteres');
      return;
    }

    try {
      setIsSubmitting(true);
      await changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setSuccessMsg('Su contraseña ha sido actualizada exitosamente en la base de datos.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        onClose();
      }, 1800);
    } catch (err: any) {
      setErrorMsg(err.message || 'Error al actualizar la contraseña');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto">
      <div className="bg-white rounded-3xl border border-republicano-border shadow-sm p-6 sm:p-8 space-y-6">
        {/* Encabezado del Formulario en el Frame Principal */}
        <div className="border-b border-slate-100 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-black font-display text-republicano-navy flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-republicano-red" />
              Cambiar Contraseña de Acceso
            </h3>
            <p className="text-xs text-republicano-gray mt-1">
              Actualice su clave de ingreso a la plataforma. El cambio se aplicará de inmediato en la base de datos.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-xs font-bold font-condensed uppercase tracking-wider text-slate-600 hover:text-republicano-navy bg-slate-100 hover:bg-slate-200 px-3.5 py-2 rounded-full transition-colors cursor-pointer self-start sm:self-auto"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Identificación del usuario actual */}
          {user && (
            <div className="bg-republicano-light border border-slate-200 rounded-xl p-3.5 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-republicano-red shrink-0" />
                <span className="font-bold text-republicano-navy">
                  Cuenta: {user.username}
                </span>
              </div>
              <span className="font-mono font-semibold text-slate-600">
                {user.rut ? `RUT: ${user.rut}` : user.email}
              </span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Contraseña Actual */}
          <div>
            <label className="block text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy mb-1.5">
              Contraseña Actual <span className="text-republicano-red">*</span>
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 pointer-events-none">
                <Lock className="w-4 h-4" />
              </span>
              <input
                type={showCurrent ? 'text' : 'password'}
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
                placeholder="Ingrese su contraseña actual"
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-republicano-light text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
                required
              />
              <button
                type="button"
                onClick={() => setShowCurrent(prev => !prev)}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-republicano-navy cursor-pointer"
                tabIndex={-1}
              >
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Nueva Contraseña */}
          <div>
            <label className="block text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy mb-1.5">
              Nueva Contraseña <span className="text-republicano-red">*</span>
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 pointer-events-none">
                <Lock className="w-4 h-4" />
              </span>
              <input
                type={showNew ? 'text' : 'password'}
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="Ingrese su nueva contraseña"
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-republicano-light text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
                required
              />
              <button
                type="button"
                onClick={() => setShowNew(prev => !prev)}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-republicano-navy cursor-pointer"
                tabIndex={-1}
              >
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Confirmar Nueva Contraseña */}
          <div>
            <label className="block text-xs font-bold font-condensed uppercase tracking-wider text-republicano-navy mb-1.5">
              Confirmar Nueva Contraseña <span className="text-republicano-red">*</span>
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 pointer-events-none">
                <Lock className="w-4 h-4" />
              </span>
              <input
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="Repita su nueva contraseña"
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-republicano-light text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-republicano-navy text-slate-800"
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirm(prev => !prev)}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-republicano-navy cursor-pointer"
                tabIndex={-1}
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Botones de Acción */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="btn-republicano-secondary px-5 py-2.5 font-bold font-condensed uppercase tracking-wider text-xs rounded-full transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-republicano-primary px-6 py-2.5 font-bold font-condensed uppercase tracking-wider text-xs rounded-full shadow-md transition-all disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
              style={{ backgroundColor: '#2b456d', color: '#ffffff' }}
            >
              <KeyRound className="w-3.5 h-3.5 text-white" />
              <span className="text-white">
                {isSubmitting ? 'Guardando...' : 'Actualizar Contraseña'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
