import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Alert } from '../common/Alert';
import { Trash2, AlertTriangle, Eye, EyeOff, Lock, ShieldAlert } from 'lucide-react';

interface DeleteAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  rut?: string | null;
  onConfirmDelete: (password: string) => Promise<void>;
  isDeleting?: boolean;
}

export const DeleteAccountModal: React.FC<DeleteAccountModalProps> = ({
  isOpen,
  onClose,
  rut,
  onConfirmDelete,
  isDeleting = false,
}) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!password.trim()) {
      setErrorMsg('Debe ingresar su contraseña actual para confirmar la baja definitiva.');
      return;
    }

    try {
      await onConfirmDelete(password);
    } catch (err: any) {
      setErrorMsg(err.message || 'Error al procesar la solicitud de baja.');
    }
  };

  const handleClose = () => {
    if (isDeleting) return;
    setPassword('');
    setErrorMsg(null);
    setShowPassword(false);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Solicitud de Baja Definitiva - Eliminar mi Cuenta"
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-5 text-slate-800">
        {errorMsg && (
          <Alert type="error" title="Atención" message={errorMsg} />
        )}

        {/* Advertencia Crítica en Rojo */}
        <div className="bg-red-50 border-2 border-[#ad0e24]/40 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5">
          <div className="p-2.5 rounded-xl bg-[#ad0e24] text-white shrink-0 mt-0.5 shadow-xs">
            <AlertTriangle className="w-5 h-5 text-white" />
          </div>
          <div className="space-y-1.5 text-xs sm:text-sm text-red-950 leading-relaxed">
            <p className="font-bold text-[#ad0e24] uppercase tracking-wide text-xs">
              Advertencia de Borrado Irreversible
            </p>
            <p className="text-red-900 font-medium">
              Luego de realizada esta acción, se borrarán <span className="font-bold underline">definitivamente</span> todos los registros relacionados a su RUN {rut ? <span className="font-mono font-bold">({rut})</span> : ''}.
            </p>
            <p className="text-red-800 text-[11px] sm:text-xs">
              Se eliminarán de forma permanente sus datos personales, certificaciones académicas, títulos, postítulos, trayectoria laboral y su cuenta de acceso a la plataforma.
            </p>
          </div>
        </div>

        {/* Nota legal estatutos / Ley 19.628 */}
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600 leading-normal flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <p>
            <span className="font-semibold text-slate-700">Nota Institucional:</span> La solicitud de baja del Repositorio de Talento es de carácter estrictamente administrativo respecto de esta plataforma y <span className="font-semibold">no implica la renuncia o desafiliación al Partido Republicano de Chile</span>.
          </p>
        </div>

        {/* Campo de Contraseña Actual */}
        <div className="space-y-1.5 pt-1">
          <label className="block text-xs font-bold font-condensed uppercase tracking-wider text-slate-800">
            Ingrese su contraseña actual para confirmar: <span className="text-[#ad0e24]">*</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Lock className="w-4 h-4" />
            </div>
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={e => {
                setPassword(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="••••••••"
              disabled={isDeleting}
              autoFocus
              className="w-full pl-10 pr-10 py-2.5 rounded-xl border-2 border-slate-200 focus:border-[#ad0e24] focus:ring-2 focus:ring-red-100 bg-white text-sm text-slate-900 transition-all outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword(prev => !prev)}
              tabIndex={-1}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Botones de Acción */}
        <div className="pt-3 border-t border-slate-200 flex flex-col-reverse sm:flex-row items-center justify-end gap-3">
          <button
            type="button"
            onClick={handleClose}
            disabled={isDeleting}
            className="w-full sm:w-auto px-5 py-2.5 rounded-full border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold font-condensed uppercase tracking-wider transition-colors cursor-pointer"
          >
            Cancelar
          </button>

          <button
            type="submit"
            disabled={isDeleting || !password.trim()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full text-xs font-bold font-condensed uppercase tracking-wider text-white shadow-md hover:shadow-lg transition-all disabled:opacity-50 cursor-pointer"
            style={{ backgroundColor: '#ad0e24', color: '#ffffff' }}
          >
            <Trash2 className="w-4 h-4 text-white" />
            <span className="text-white font-bold">
              {isDeleting ? 'Eliminando Cuenta...' : 'Sí, Eliminar mi Cuenta Definitivamente'}
            </span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
