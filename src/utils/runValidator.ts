/**
 * Utilidad de validación y formateo de RUN/RUT chileno usando el algoritmo Módulo 11.
 * Formato estándar del sistema: RUN sin puntos con guion (ej: 13961491-7).
 */

export interface RunValidationResult {
  isValid: boolean;
  cleanRun: string; // Formato estándar: XXXXXXXX-Y
  formatted: string; // Formato con puntos: XX.XXX.XXX-Y
  error?: string;
}

/**
 * Limpia cualquier caracter ajeno a números y la letra K/k
 */
export function cleanRun(rawRun: string | null | undefined): string {
  if (!rawRun) return '';
  return rawRun.replace(/[^0-9kK]/g, '').toUpperCase();
}

/**
 * Calcula el Dígito Verificador teórico de una secuencia numérica mediante Módulo 11.
 */
export function calculateDv(bodyDigits: string): string {
  if (!bodyDigits || !/^\d+$/.test(bodyDigits)) return '';

  let sum = 0;
  let multiplier = 2;

  // Recorrer de derecha a izquierda
  for (let i = bodyDigits.length - 1; i >= 0; i--) {
    sum += parseInt(bodyDigits[i], 10) * multiplier;
    multiplier = multiplier === 7 ? 2 : multiplier + 1;
  }

  const remainder = 11 - (sum % 11);
  if (remainder === 11) return '0';
  if (remainder === 10) return 'K';
  return remainder.toString();
}

/**
 * Valida un RUN chileno completo (cuerpo + dígito verificador).
 */
export function validateRun(runInput: string | null | undefined): RunValidationResult {
  if (!runInput || typeof runInput !== 'string') {
    return { isValid: false, cleanRun: '', formatted: '', error: 'El RUN es requerido' };
  }

  const cleaned = cleanRun(runInput);

  if (cleaned.length < 8 || cleaned.length > 9) {
    return {
      isValid: false,
      cleanRun: cleaned,
      formatted: cleaned,
      error: 'Longitud de RUN inválida (debe tener entre 7 y 8 dígitos más DV)',
    };
  }

  const body = cleaned.slice(0, -1);
  const dv = cleaned.slice(-1);

  if (!/^\d+$/.test(body)) {
    return {
      isValid: false,
      cleanRun: cleaned,
      formatted: cleaned,
      error: 'El cuerpo del RUN debe contener solo números',
    };
  }

  const expectedDv = calculateDv(body);
  const isValid = expectedDv === dv;

  const standardRun = `${body}-${dv}`;

  // Formato con puntos para vista estética
  const formattedWithDots = `${body.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}-${dv}`;

  if (!isValid) {
    return {
      isValid: false,
      cleanRun: standardRun,
      formatted: formattedWithDots,
      error: `Dígito verificador incorrecto (esperado: ${expectedDv}, recibido: ${dv})`,
    };
  }

  return {
    isValid: true,
    cleanRun: standardRun,
    formatted: formattedWithDots,
  };
}

/**
 * Formatea mientras el usuario tipea: '139614917' -> '13961491-7'
 */
export function formatRunInput(value: string): string {
  if (!value) return '';
  const cleaned = cleanRun(value);
  if (cleaned.length <= 1) return cleaned;
  
  const body = cleaned.slice(0, -1);
  const dv = cleaned.slice(-1);
  return `${body}-${dv}`;
}
