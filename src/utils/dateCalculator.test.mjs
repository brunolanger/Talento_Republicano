import test from 'node:test';
import assert from 'node:assert/strict';
import { 
  calculateAge, 
  getCurrentMonthYear, 
  isValidMonthYear, 
  formatMonthYearInput, 
  validateExperienceDateRange 
} from './dateCalculator.ts';

test('calculateAge - calcula correctamente la edad en años con formato ISO (YYYY-MM-DD)', () => {
  const refDate = new Date(2026, 10, 3); // 3 de Noviembre de 2026

  // 1. Cumpleaños ya ocurrido en el año
  assert.equal(calculateAge('1980-01-10', refDate), 46);

  // 2. Cumpleaños exacto hoy
  assert.equal(calculateAge('1990-11-03', refDate), 36);

  // 3. Cumpleaños aún no ocurre en el año (mes posterior)
  assert.equal(calculateAge('2000-12-15', refDate), 25);

  // 4. Cumpleaños aún no ocurre en el año (mismo mes, día posterior)
  assert.equal(calculateAge('1995-11-10', refDate), 30);
});

test('calculateAge - soporta formatos alternativos DD-MM-YYYY y DD/MM/YYYY', () => {
  const refDate = new Date(2026, 10, 3);
  assert.equal(calculateAge('10-01-1980', refDate), 46);
  assert.equal(calculateAge('10/01/1980', refDate), 46);
});

test('calculateAge - maneja de forma segura valores nulos, vacíos o indefinidos', () => {
  assert.equal(calculateAge(null), null);
  assert.equal(calculateAge(undefined), null);
  assert.equal(calculateAge(''), null);
  assert.equal(calculateAge('   '), null);
});

test('calculateAge - maneja fechas inválidas, futuras o fuera de rango', () => {
  const refDate = new Date(2026, 10, 3);
  // Fecha futura
  assert.equal(calculateAge('2030-01-01', refDate), null);
  // Texto no fecha
  assert.equal(calculateAge('no-es-fecha', refDate), null);
  // Mes inválido
  assert.equal(calculateAge('1990-15-40', refDate), null);
  // Edad absurda (> 130 años)
  assert.equal(calculateAge('1850-01-01', refDate), null);
});

test('getCurrentMonthYear - retorna el mes y año actual en formato MM/AAAA', () => {
  const current = getCurrentMonthYear();
  assert.match(current, /^\d{2}\/\d{4}$/);
  const [mm, yyyy] = current.split('/').map(Number);
  const now = new Date();
  assert.equal(mm, now.getMonth() + 1);
  assert.equal(yyyy, now.getFullYear());
});

test('isValidMonthYear - valida estrictamente formato MM/AAAA y rechaza texto arbitrario', () => {
  // Casos válidos
  assert.equal(isValidMonthYear('03/2025'), true);
  assert.equal(isValidMonthYear('11/2026'), true);
  assert.equal(isValidMonthYear('01/1990'), true);
  assert.equal(isValidMonthYear('12/2024'), true);

  // Casos inválidos (incluyendo el caso de error de usuario: 'marz/5258')
  assert.equal(isValidMonthYear('marz/5258'), false);
  assert.equal(isValidMonthYear('00/2025'), false);
  assert.equal(isValidMonthYear('13/2025'), false);
  assert.equal(isValidMonthYear('3/2025'), false);
  assert.equal(isValidMonthYear('03/25'), false);
  assert.equal(isValidMonthYear('Presente'), false);
  assert.equal(isValidMonthYear(''), false);
  assert.equal(isValidMonthYear(null), false);
  assert.equal(isValidMonthYear(undefined), false);
  assert.equal(isValidMonthYear('1800/12'), false);
});

test('formatMonthYearInput - formatea dígitos y excluye caracteres de texto', () => {
  // Elimina letras y caracteres no numéricos
  assert.equal(formatMonthYearInput('marz/5258'), '52/58');
  assert.equal(formatMonthYearInput('032025'), '03/2025');
  assert.equal(formatMonthYearInput('03'), '03');
  assert.equal(formatMonthYearInput('0'), '0');
  assert.equal(formatMonthYearInput(''), '');
  // Máximo 6 dígitos numéricos (MM/AAAA)
  assert.equal(formatMonthYearInput('0320259999'), '03/2025');
});

test('validateExperienceDateRange - valida rangos y lógica de empleo actual', () => {
  // Rango cerrado válido
  const res1 = validateExperienceDateRange('03/2021', '12/2023', false);
  assert.equal(res1.isValid, true);

  // Empleo actual válido (isCurrentJob = true)
  const res2 = validateExperienceDateRange('03/2021', '', true);
  assert.equal(res2.isValid, true);

  // Inicio con formato inválido tipo texto
  const res3 = validateExperienceDateRange('marz/5258', '11/2026', false);
  assert.equal(res3.isValid, false);
  assert.match(res3.error || '', /fecha de inicio debe tener formato numérico/);

  // Fin anterior a inicio
  const res4 = validateExperienceDateRange('12/2025', '03/2025', false);
  assert.equal(res4.isValid, false);
  assert.match(res4.error || '', /no puede ser anterior/);

  // Fin vacío sin marcar empleo actual
  const res5 = validateExperienceDateRange('03/2021', '', false);
  assert.equal(res5.isValid, false);
  assert.match(res5.error || '', /Debe ingresar la fecha de fin/);
});
