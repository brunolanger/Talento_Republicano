/**
 * Utilidades puras e inmutables para el flujo seguro de Recuperación de Contraseñas.
 * Sin dependencias de DOM, React ni red.
 */

export const RECOVERY_TOKEN_LENGTH = 64;
export const RECOVERY_PASSWORD_MIN_LENGTH = 8;

export const UNIFORM_RECOVERY_SUCCESS_MESSAGE =
  'Si el RUT ingresado se encuentra registrado y posee un correo electrónico válido asociado, hemos enviado un enlace seguro para restablecer tu contraseña (válido por 30 minutos). Revisa tu bandeja de entrada y carpeta de spam.';

export interface PasswordStrengthRule {
  id: 'minLength' | 'hasUppercase' | 'hasLowercase' | 'hasNumber' | 'hasSpecial';
  label: string;
  passed: boolean;
}

export interface PasswordStrengthEvaluation {
  rules: readonly PasswordStrengthRule[];
  allRulesPassed: boolean;
  matchesConfirmation: boolean;
  isValid: boolean;
  errorMessage: string | null;
}

/**
 * Valida estrictamente que un token de recuperación tenga formato hexadecimal de 256 bits (64 caracteres).
 */
export function isValidRecoveryTokenFormat(rawToken?: string | null): boolean {
  if (!rawToken || typeof rawToken !== 'string') return false;
  return /^[a-fA-F0-9]{64}$/.test(rawToken.trim());
}

/**
 * Extrae y valida el parámetro `reset_token` desde un query string de URL.
 */
export function extractResetTokenFromSearch(search?: string | null): string | null {
  if (!search || typeof search !== 'string') return null;

  try {
    const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
    const candidate = (params.get('reset_token') || '').trim();
    return isValidRecoveryTokenFormat(candidate) ? candidate.toLowerCase() : null;
  } catch {
    return null;
  }
}

/**
 * Evalúa la fortaleza de una nueva contraseña según los protocolos de seguridad del sistema:
 * - Mínimo 8 caracteres
 * - Al menos 1 mayúscula, 1 minúscula, 1 número y 1 carácter especial
 * - Confirmación idéntica
 */
export function evaluateRecoveryPasswordStrength(
  rawPassword?: string | null,
  rawConfirmPassword?: string | null
): PasswordStrengthEvaluation {
  const password = (rawPassword || '').trim();
  const confirmPassword = (rawConfirmPassword || '').trim();

  const minLength = password.length >= RECOVERY_PASSWORD_MIN_LENGTH;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9\s]/.test(password);

  const rules: readonly PasswordStrengthRule[] = Object.freeze([
    { id: 'minLength', label: `Mínimo ${RECOVERY_PASSWORD_MIN_LENGTH} caracteres`, passed: minLength },
    { id: 'hasUppercase', label: 'Al menos una letra mayúscula (A-Z)', passed: hasUppercase },
    { id: 'hasLowercase', label: 'Al menos una letra minúscula (a-z)', passed: hasLowercase },
    { id: 'hasNumber', label: 'Al menos un número (0-9)', passed: hasNumber },
    { id: 'hasSpecial', label: 'Al menos un carácter especial (!@#$%&*)', passed: hasSpecial },
  ]);

  const allRulesPassed = minLength && hasUppercase && hasLowercase && hasNumber && hasSpecial;
  const matchesConfirmation = password.length > 0 && password === confirmPassword;

  let errorMessage: string | null = null;
  if (!password) {
    errorMessage = 'Debe ingresar una nueva contraseña.';
  } else if (!allRulesPassed) {
    errorMessage = 'La nueva contraseña debe cumplir con todos los requisitos de seguridad.';
  } else if (!confirmPassword) {
    errorMessage = 'Debe confirmar la nueva contraseña.';
  } else if (!matchesConfirmation) {
    errorMessage = 'Las contraseñas ingresadas no coinciden.';
  }

  return {
    rules,
    allRulesPassed,
    matchesConfirmation,
    isValid: allRulesPassed && matchesConfirmation,
    errorMessage,
  };
}

/**
 * Traduce el código técnico de invalidez de token en un mensaje claro para el usuario.
 */
export function getInvalidTokenReasonMessage(reason?: string | null): string {
  switch ((reason || '').toLowerCase()) {
    case 'expired':
      return 'El enlace de recuperación ha expirado (validez máxima de 30 minutos). Por favor solicita un nuevo enlace.';
    case 'used':
      return 'Este enlace de recuperación ya fue utilizado previamente. Si necesitas cambiar tu clave otra vez, solicita uno nuevo.';
    case 'not_found':
    case 'invalid':
    default:
      return 'El enlace de recuperación no es válido o fue revocado. Por favor solicita uno nuevo desde el formulario de ingreso.';
  }
}
