/**
 * Utilidades para cálculo de periodos, años y ordenamiento cronológico de experiencia laboral.
 * Formato esperado en BD: 'MM/YYYY' (ej: '03/2021') o 'Presente'.
 */

export interface DateMonthYear {
  month: number; // 1 - 12
  year: number;
}

/**
 * Determina si una cadena de fecha corresponde a un cargo activo ('Presente' / 'Actualidad')
 */
export function isPresentDate(dateStr: string | null | undefined): boolean {
  if (!dateStr || typeof dateStr !== 'string') return false;
  const normalized = dateStr.trim().toLowerCase();
  return normalized === 'presente' || normalized === 'actualidad' || normalized === 'actual';
}

/**
 * Parsea una cadena 'MM/YYYY', 'YYYY-MM', 'YYYY' o 'Presente'
 */
export function parseMonthYear(dateStr: string | null | undefined): DateMonthYear | null {
  if (!dateStr || typeof dateStr !== 'string') return null;

  if (isPresentDate(dateStr)) {
    const now = new Date();
    return {
      month: now.getMonth() + 1,
      year: now.getFullYear(),
    };
  }

  const trimmed = dateStr.trim();

  // 1. Formato 'MM/YYYY' o 'M/YYYY' (o con guion 'MM-YYYY')
  const matchMmYyyy = trimmed.match(/^(\d{1,2})[\/\-](\d{4})$/);
  if (matchMmYyyy) {
    const month = parseInt(matchMmYyyy[1], 10);
    const year = parseInt(matchMmYyyy[2], 10);
    if (month >= 1 && month <= 12 && year >= 1950 && year <= 2100) {
      return { month, year };
    }
  }

  // 2. Formato 'YYYY-MM' o 'YYYY/MM'
  const matchYyyyMm = trimmed.match(/^(\d{4})[\/\-](\d{1,2})$/);
  if (matchYyyyMm) {
    const year = parseInt(matchYyyyMm[1], 10);
    const month = parseInt(matchYyyyMm[2], 10);
    if (month >= 1 && month <= 12 && year >= 1950 && year <= 2100) {
      return { month, year };
    }
  }

  // 3. Formato solo año 'YYYY'
  const matchYyyy = trimmed.match(/^(\d{4})$/);
  if (matchYyyy) {
    const year = parseInt(matchYyyy[1], 10);
    if (year >= 1950 && year <= 2100) {
      return { month: 1, year };
    }
  }

  return null;
}

/**
 * Convierte una fecha 'MM/YYYY' o 'Presente' a un puntaje numérico de meses para comparación cronológica
 */
function getChronologicalScore(dateStr: string | null | undefined, isEndField = false): number {
  if (isEndField && isPresentDate(dateStr)) {
    // Un trabajo en curso ('Presente') siempre es más reciente que uno finalizado
    const now = new Date();
    return (now.getFullYear() * 12 + (now.getMonth() + 1)) + 100000;
  }
  const parsed = parseMonthYear(dateStr);
  if (!parsed) return 0;
  return parsed.year * 12 + parsed.month;
}

/**
 * Ordena de forma inmutable una lista de experiencias laborales cronológicamente
 * en orden descendente (desde la más reciente hasta la más antigua).
 * Criterio:
 *  1° Fecha de término (exp_fin) descendente ('Presente' primero)
 *  2° Fecha de inicio (exp_inicio) descendente
 */
export function sortExperienciasDesc<T extends { exp_inicio?: string; exp_fin?: string }>(
  experiencias: readonly T[]
): T[] {
  if (!experiencias || experiencias.length === 0) return [];

  return [...experiencias].sort((a, b) => {
    const endA = getChronologicalScore(a.exp_fin, true);
    const endB = getChronologicalScore(b.exp_fin, true);

    if (endB !== endA) {
      return endB - endA;
    }

    const startA = getChronologicalScore(a.exp_inicio, false);
    const startB = getChronologicalScore(b.exp_inicio, false);
    return startB - startA;
  });
}

/**
 * Calcula los meses de diferencia entre inicio y fin
 */
export function calculateMonthsDifference(startStr: string, endStr: string): number {
  const start = parseMonthYear(startStr);
  const end = parseMonthYear(endStr);

  if (!start || !end) return 0;

  const totalStartMonths = start.year * 12 + start.month;
  const totalEndMonths = end.year * 12 + end.month;

  const diff = totalEndMonths - totalStartMonths;
  return diff >= 0 ? diff + 1 : 0; // +1 para incluir el mes en curso
}

/**
 * Calcula los años de experiencia (con 1 decimal)
 */
export function calculateYearsOfExperience(startStr: string, endStr: string): number {
  const months = calculateMonthsDifference(startStr, endStr);
  return Math.round((months / 12) * 10) / 10;
}

/**
 * Calcula los años acumulados totales de una lista de experiencias laborales
 */
export function calculateTotalExperienceYears(
  experiencias: Array<{ exp_inicio: string; exp_fin: string }>
): number {
  if (!experiencias || experiencias.length === 0) return 0;

  let totalMonths = 0;
  for (const exp of experiencias) {
    totalMonths += calculateMonthsDifference(exp.exp_inicio, exp.exp_fin);
  }

  return Math.round((totalMonths / 12) * 10) / 10;
}

/**
 * Formatea la experiencia en texto amigable, ej: "3 años 4 meses"
 */
export function formatExperienceDuration(startStr: string, endStr: string): string {
  const totalMonths = calculateMonthsDifference(startStr, endStr);
  if (totalMonths <= 0) return '0 meses';

  const years = Math.floor(totalMonths / 12);
  const remainingMonths = totalMonths % 12;

  const parts: string[] = [];
  if (years > 0) {
    parts.push(`${years} ${years === 1 ? 'año' : 'años'}`);
  }
  if (remainingMonths > 0) {
    parts.push(`${remainingMonths} ${remainingMonths === 1 ? 'mes' : 'meses'}`);
  }

  return parts.join(' ');
}

/**
 * Obtiene el puntaje jerárquico de un tipo de titulación para ordenamiento descendente:
 * Doctorado (7) > Magister (6) > Título Profesional (5) > Título Técnico (4) > Especialización (3) > Diploma (2) > Curso (1)
 */
export function getTitulacionRank(tipo: string | null | undefined): number {
  if (!tipo || typeof tipo !== 'string') return 0;

  const normalized = tipo
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (normalized.includes('doctorado')) return 7;
  if (normalized.includes('magister') || normalized.includes('master')) return 6;
  if (normalized.includes('titulo profesional')) return 5;
  if (normalized.includes('titulo tecnico')) return 4;
  if (normalized.includes('especializacion')) return 3;
  if (normalized.includes('diploma')) return 2;
  if (normalized.includes('curso')) return 1;

  return 0;
}

/**
 * Ordena de forma inmutable una lista de Títulos y Postítulos:
 *  1° Por jerarquía de Tipo de Titulación descendente:
 *     Doctorado > Magister > Título Profesional > Título Técnico > Especialización > Diploma > Curso
 *  2° En caso de empate en el tipo, desde la fecha/año más actual a la más antigua (En Curso / mayor pos_anio primero).
 */
export function sortPostitulosDesc<
  T extends {
    pos_tipo_postitulo?: string;
    pos_anio?: number | null;
    pos_estado?: string;
    created_at?: string;
  }
>(postitulos: readonly T[]): T[] {
  if (!postitulos || postitulos.length === 0) return [];

  return [...postitulos].sort((a, b) => {
    const rankA = getTitulacionRank(a.pos_tipo_postitulo);
    const rankB = getTitulacionRank(b.pos_tipo_postitulo);

    if (rankB !== rankA) {
      return rankB - rankA;
    }

    const getYearScore = (item: T): number => {
      if (item.pos_anio && Number(item.pos_anio) > 0) {
        return Number(item.pos_anio);
      }
      if ((item.pos_estado || '').trim().toLowerCase() === 'en curso') {
        return 9999;
      }
      return 0;
    };

    const yearA = getYearScore(a);
    const yearB = getYearScore(b);

    if (yearB !== yearA) {
      return yearB - yearA;
    }

    const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
    const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
    return timeB - timeA;
  });
}

/**
 * Calcula la edad en años cumplidos a partir de una fecha de nacimiento.
 * Soporta formatos 'YYYY-MM-DD', 'YYYY/MM/DD', 'DD-MM-YYYY', 'DD/MM/YYYY' e ISO strings.
 * Retorna null si la fecha es nula, vacía, inválida, futura o fuera de rangos biológicos estándar.
 */
export function calculateAge(
  birthDateStr: string | null | undefined,
  referenceDate: Date = new Date()
): number | null {
  if (!birthDateStr || typeof birthDateStr !== 'string') return null;

  const trimmed = birthDateStr.trim();
  if (!trimmed) return null;

  let birthYear: number;
  let birthMonth: number;
  let birthDay: number;

  // 1. Formato YYYY-MM-DD o YYYY/MM/DD
  const matchIso = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (matchIso) {
    birthYear = parseInt(matchIso[1], 10);
    birthMonth = parseInt(matchIso[2], 10);
    birthDay = parseInt(matchIso[3], 10);
  } else {
    // 2. Formato DD-MM-YYYY o DD/MM/YYYY
    const matchLatam = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (matchLatam) {
      birthDay = parseInt(matchLatam[1], 10);
      birthMonth = parseInt(matchLatam[2], 10);
      birthYear = parseInt(matchLatam[3], 10);
    } else {
      const parsed = new Date(trimmed);
      if (isNaN(parsed.getTime())) return null;
      birthYear = parsed.getFullYear();
      birthMonth = parsed.getMonth() + 1;
      birthDay = parsed.getDate();
    }
  }

  if (
    isNaN(birthYear) || isNaN(birthMonth) || isNaN(birthDay) ||
    birthMonth < 1 || birthMonth > 12 ||
    birthDay < 1 || birthDay > 31
  ) {
    return null;
  }

  const currentYear = referenceDate.getFullYear();
  const currentMonth = referenceDate.getMonth() + 1;
  const currentDay = referenceDate.getDate();

  let age = currentYear - birthYear;
  if (currentMonth < birthMonth || (currentMonth === birthMonth && currentDay < birthDay)) {
    age--;
  }

  if (age < 0 || age > 130) {
    return null;
  }

  return age;
}

/**
 * Retorna el mes y año actual en formato numérico estándar 'MM/AAAA' (ej: '11/2026')
 */
export function getCurrentMonthYear(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = now.getFullYear();
  return `${month}/${year}`;
}

/**
 * Valida estrictamente si una cadena corresponde al formato numérico 'MM/AAAA'
 * con mes entre 01 y 12 y año válido de 4 dígitos (ej: '03/2025').
 * Rechaza cadenas con texto como 'marz/5258', años irreales o meses fuera de rango.
 */
export function isValidMonthYear(dateStr: string | null | undefined): boolean {
  if (!dateStr || typeof dateStr !== 'string') return false;
  const trimmed = dateStr.trim();
  const match = trimmed.match(/^(\d{2})\/(\d{4})$/);
  if (!match) return false;

  const month = parseInt(match[1], 10);
  const year = parseInt(match[2], 10);
  const currentYear = new Date().getFullYear();

  // Rango de año válido: desde 1950 hasta año actual + 2
  return month >= 1 && month <= 12 && year >= 1950 && year <= currentYear + 2;
}

/**
 * Aplica máscara de entrada numérica para campos de fecha:
 * Permite solo dígitos numéricos y autoinserta la barra '/' en formato MM/AAAA (máx 7 caracteres).
 */
export function formatMonthYearInput(value: string): string {
  if (!value) return '';
  const digits = value.replace(/\D/g, '').slice(0, 6);
  if (digits.length <= 2) {
    return digits;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

/**
 * Valida la consistencia de un rango de fechas de experiencia laboral (inicio y fin)
 */
export function validateExperienceDateRange(
  inicioStr: string,
  finStr: string,
  isCurrentJob = false
): { isValid: boolean; error?: string } {
  if (!inicioStr || !inicioStr.trim()) {
    return { isValid: false, error: 'Debe ingresar la fecha de inicio.' };
  }

  if (!isValidMonthYear(inicioStr)) {
    return {
      isValid: false,
      error: 'La fecha de inicio debe tener formato numérico válido MM/AAAA (ej: 03/2025).',
    };
  }

  const effectiveFin = isCurrentJob ? getCurrentMonthYear() : finStr;

  if (!effectiveFin || !effectiveFin.trim()) {
    return { isValid: false, error: 'Debe ingresar la fecha de fin o indicar que trabaja actualmente allí.' };
  }

  if (!isValidMonthYear(effectiveFin)) {
    return {
      isValid: false,
      error: 'La fecha de fin debe tener formato numérico válido MM/AAAA (ej: 11/2026) o marcar "Actualmente en este Trabajo".',
    };
  }

  const startParsed = parseMonthYear(inicioStr);
  const endParsed = parseMonthYear(effectiveFin);

  if (startParsed && endParsed) {
    const startScore = startParsed.year * 12 + startParsed.month;
    const endScore = endParsed.year * 12 + endParsed.month;
    if (endScore < startScore) {
      return {
        isValid: false,
        error: isCurrentJob
          ? 'La fecha de inicio no puede ser posterior al mes actual.'
          : 'La fecha de fin no puede ser anterior a la fecha de inicio.',
      };
    }
  }

  return { isValid: true };
}



