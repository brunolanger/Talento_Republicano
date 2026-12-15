import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateRubroDistribution } from './rubroDistribution.ts';

test('calculateRubroDistribution - calcula distribución de rubros y candidatos únicos correctamente', () => {
  const candidates = [
    {
      user_id: 'c1',
      experiencias: [
        { exp_rubro: 'Sector Público' },
        { exp_rubro: 'Sector Público' }, // Repetido en el mismo candidato
        { exp_rubro: 'Educación / Capacitación' },
      ],
    },
    {
      user_id: 'c2',
      experiencias: [
        { exp_rubro: 'Sector Público' },
      ],
    },
    {
      user_id: 'c3',
      experiencias: [
        { exp_rubro: 'Bancos / Financieras' },
      ],
    },
    {
      user_id: 'c4',
      experiencias: [], // Sin experiencias
    },
  ];

  const result = calculateRubroDistribution(candidates);

  assert.equal(result.length, 3);

  // Sector Público debe ser el primero con 2 candidatos y 3 experiencias
  assert.equal(result[0].rubro, 'Sector Público');
  assert.equal(result[0].candidateCount, 2);
  assert.equal(result[0].experienceCount, 3);
  assert.equal(result[0].percentage, 50); // 2 de 4 candidatos = 50%

  // Los siguientes empatados con 1 candidato cada uno: Educación vs Bancos (ordenados alfabéticamente)
  assert.equal(result[1].rubro, 'Bancos / Financieras');
  assert.equal(result[1].candidateCount, 1);
  assert.equal(result[1].percentage, 25);

  assert.equal(result[2].rubro, 'Educación / Capacitación');
  assert.equal(result[2].candidateCount, 1);
  assert.equal(result[2].percentage, 25);
});

test('calculateRubroDistribution - maneja colecciones vacías y datos nulos de forma resiliente', () => {
  assert.deepEqual(calculateRubroDistribution([]), []);
  assert.deepEqual(calculateRubroDistribution(null), []);
  assert.deepEqual(calculateRubroDistribution(undefined), []);
  assert.deepEqual(calculateRubroDistribution([{ user_id: 'c1', experiencias: [] }]), []);
  assert.deepEqual(
    calculateRubroDistribution([
      { user_id: 'c1', experiencias: [{ exp_rubro: '   ' }] },
      null,
    ]),
    []
  );
});
