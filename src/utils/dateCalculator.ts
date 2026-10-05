/**
 * Utilidades para cálculo de periodos y años de experiencia laboral.
 * Formato esperado en BD: 'MM/YYYY' (ej: '03/2021') o 'Presente'.
 */

export interface DateMonthYear {
  month: number; // 1 - 12
  year: number;
}

/**
 * Parsea una cadena 'MM/YYYY' o 'Presente'
 */
export function parseMonthYear(dateStr: string | null | undefined): DateMonthYear | null {
  if (!dateStr || typeof dateStr !== 'string') return null;

  const normalized = dateStr.trim().toLowerCase();
  if (normalized === 'presente' || normalized === 'actualidad') {
    const now = new Date();
    return {
      month: now.getMonth() + 1,
      year: now.getFullYear(),
    };
  }

  // Regex para 'MM/YYYY' o 'M/YYYY'
  const match = dateStr.trim().match(/^(\d{1,2})[\/\-](\d{4})$/);
  if (!match) return null;

  const month = parseInt(match[1], 10);
  const year = parseInt(match[2], 10);

  if (month < 1 || month > 12) return null;
  if (year < 1950 || year > 2100) return null;

  return { month, year };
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
