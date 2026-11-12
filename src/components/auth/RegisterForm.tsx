import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Lock, Mail, User, CreditCard, AlertCircle, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { formatRunInput, validateRun } from '../../utils/runValidator';

interface RegisterFormProps {
  onSuccess?: () => void;
  onSwitchToLogin?: () => void;
}

export const RegisterForm: React.FC<RegisterFormProps> = ({
  onSuccess,
  onSwitchToLogin,
}) => {
  const { register, error, clearError, loading } = useAuth();
  const [rut, setRut] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleRutChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setRut(formatRunInput(e.target.value));
    if (localError) setLocalError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearError();

    if (!rut.trim() || !username.trim() || !email.trim() || !password) {
      setLocalError('Por favor complete todos los campos');
      return;
    }

    const runCheck = validateRun(rut.trim());
    if (!runCheck.isValid) {
      setLocalError(runCheck.error || 'El RUT ingresado no es válido');
      return;
    }

    if (password !== confirmPassword) {
      setLocalError('Las contraseñas ingresadas no coinciden');
      return;
    }

    if (password.length < 6) {
      setLocalError('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    try {
      await register({
        rut: runCheck.cleanRun,
        username: username.trim(),
        email: email.trim(),
        password,
      });
      if (onSuccess) onSuccess();
    } catch {
      // Error manejado en contexto
    }
  };

  return (
    <div className="w-full max-w-md mx-auto bg-white p-8 sm:p-10 rounded-3xl shadow-xl border border-republicano-border">
      {/* Encabezado */}
      <div className="text-center mb-7">
        <img 
          src="./logo-republicano.svg" 
          alt="Partido Republicano" 
          className="h-12 w-auto mx-auto mb-4"
        />
        <h2 className="text-2xl font-black font-display text-republicano-navy tracking-tight">
          Registro de Postulante
        </h2>
        <p className="text-xs text-republicano-gray mt-1 font-medium">
          Crea tu cuenta para respaldar tus antecedentes curriculares
        </p>
      </div>

      {/* Alerta de Error */}
      {(localError || error) && (
        <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-2.5 text-xs text-rose-700">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span className="flex-1">{localError || error}</span>
        </div>
      )}

      {/* Formulario */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5">
            RUT
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
              <CreditCard className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={rut}
              onChange={handleRutChange}
              maxLength={10}
              placeholder="Ej: 12345678-9"
              className="w-full pl-10 pr-4 py-2.5 bg-republicano-light border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-republicano-navy focus:bg-white transition-all text-slate-800"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5">
            Nombre de Usuario
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
              <User className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="Ej: jperez_chile"
              className="w-full pl-10 pr-4 py-2.5 bg-republicano-light border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy focus:bg-white transition-all text-slate-800"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5">
            Correo Electrónico
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
              <Mail className="w-4 h-4" />
            </span>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="tu_correo@dominio.cl"
              className="w-full pl-10 pr-4 py-2.5 bg-republicano-light border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy focus:bg-white transition-all text-slate-800"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5">
            Contraseña
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
              <Lock className="w-4 h-4" />
            </span>
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              className="w-full pl-10 pr-10 py-2.5 bg-republicano-light border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy focus:bg-white transition-all text-slate-800"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(prev => !prev)}
              tabIndex={-1}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
              aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
              title={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase font-condensed tracking-wider text-republicano-navy mb-1.5">
            Confirmar Contraseña
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
              <Lock className="w-4 h-4" />
            </span>
            <input
              type={showConfirmPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="Repite la contraseña"
              className="w-full pl-10 pr-10 py-2.5 bg-republicano-light border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-republicano-navy focus:bg-white transition-all text-slate-800"
              required
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(prev => !prev)}
              tabIndex={-1}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
              aria-label={showConfirmPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
              title={showConfirmPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
            >
              {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-republicano-red w-full py-3.5 px-4 font-bold font-condensed uppercase tracking-wider text-base rounded-full shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 group disabled:opacity-50 cursor-pointer"
          style={{ backgroundColor: '#ad0e24', color: '#ffffff' }}
        >
          {loading ? (
            <span className="text-white">Creando cuenta...</span>
          ) : (
            <>
              <span className="text-white">Registrarse como Candidato</span>
              <ArrowRight className="w-4 h-4 text-white group-hover:translate-x-1 transition-transform" />
            </>
          )}
        </button>
      </form>

      {/* Enlace a Login */}
      {onSwitchToLogin && (
        <div className="mt-6 text-center text-xs text-slate-600 font-medium">
          ¿Ya posees una cuenta registrada?{' '}
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="font-bold text-republicano-navy hover:underline ml-1"
          >
            Inicia sesión aquí
          </button>
        </div>
      )}
    </div>
  );
};
