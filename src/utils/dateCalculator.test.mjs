import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateAge } from './dateCalculator.ts';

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
