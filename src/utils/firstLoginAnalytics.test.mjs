import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractUserFirstEntries,
  aggregateFirstEntriesByGranularity,
  buildFirstLoginDashboardData,
  buildFirstEntriesCsv,
  getWeekStartDayKey,
} from './firstLoginAnalytics.ts';

const SAMPLE_CANDIDATES = [
  {
    user_id: 'u1',
    user_rut: '11111111-1',
    username: 'cand1',
    user_email: 'u1@test.cl',
    rol: 'usuario',
    acepta: true,
    user_updated_at: '2026-11-18T15:00:00.000Z',
    datosPersonales: {
      rut: '11111111-1',
      nombres: 'Ana',
      apellido_paterno: 'Silva',
      nacionalidad: 'Chilena',
      pais: 'Chile',
      region: 'La Araucanía',
      comuna: 'Temuco',
    },
    postitulos: [],
    experiencias: [],
  },
  {
    user_id: 'u2',
    user_rut: '22222222-2',
    username: 'cand2',
    user_email: 'u2@test.cl',
    rol: 'Usuario',
    acepta: false,
    datosPersonales: {
      rut: '22222222-2',
      nombres: 'Carlos',
      apellido_paterno: 'Mora',
      nacionalidad: 'Chilena',
      pais: 'Chile',
      region: 'La Araucanía',
      comuna: 'Villarrica',
    },
    postitulos: [],
    experiencias: [],
  },
  {
    user_id: 'r1',
    user_rut: '33333333-3',
    username: 'rec1',
    user_email: 'r1@test.cl',
    rol: 'Reclutador',
    acepta: true,
    user_updated_at: '2026-12-02T15:00:00.000Z',
    datosPersonales: {
      rut: '33333333-3',
      nombres: 'María',
      apellido_paterno: 'Rojas',
      nacionalidad: 'Chilena',
      pais: 'Chile',
      region: 'La Araucanía',
      comuna: 'Temuco',
    },
    postitulos: [],
    experiencias: [],
  },
  {
    user_id: 'a1',
    user_rut: '13961491-7',
    username: 'Admin',
    user_email: 'admin@test.cl',
    rol: 'Administrador',
    acepta: true,
    user_updated_at: '2026-11-10T15:00:00.000Z',
    datosPersonales: null,
    postitulos: [],
    experiencias: [],
  },
];

const SAMPLE_CLICK_LOGS = [
  // Usuario 1 vuelve a ingresar más tarde (NO debe duplicarse ni cambiar su primer día)
  {
    candidato_rut: '11111111-1',
    reclutador_username: 'cand1',
    reclutador_rol: 'USER_LOGIN',
    created_at: '2026-12-04T15:00:00.000Z',
  },
  // Usuario 2 ingresa por primera vez el 2026-12-02 y luego el 2026-12-03
  {
    candidato_rut: '22222222-2',
    reclutador_username: 'cand2',
    reclutador_rol: 'USER_LOGIN',
    created_at: '2026-12-03T15:00:00.000Z',
  },
  {
    candidato_rut: '22222222-2',
    reclutador_username: 'cand2',
    reclutador_rol: 'USER_LOGIN',
    created_at: '2026-12-02T14:00:00.000Z',
  },
  // Reclutador 1 hizo clic el 2026-11-20 (antes de su updated_at del 02/12 -> toma 2026-11-20)
  {
    candidato_rut: '11111111-1',
    reclutador_rut: '33333333-3',
    reclutador_username: 'rec1',
    reclutador_rol: 'Reclutador',
    created_at: '2026-11-20T15:00:00.000Z',
  },
  // Admin login (debe excluirse de las series Usuario/Reclutador)
  {
    candidato_rut: '13961491-7',
    reclutador_username: 'Admin',
    reclutador_rol: 'USER_LOGIN',
    created_at: '2026-12-01T15:00:00.000Z',
  },
  // Marcador de creación de cuenta (NO es un login del usuario)
  {
    candidato_rut: '99999999-9',
    reclutador_username: 'Admin',
    reclutador_rol: 'ACCOUNT_CREATED',
    created_at: '2026-12-01T15:00:00.000Z',
  },
];

test('extractUserFirstEntries - deduplica por RUT tomando la fecha más antigua y separa Usuario vs Reclutador', () => {
  const records = extractUserFirstEntries(SAMPLE_CANDIDATES, SAMPLE_CLICK_LOGS, []);

  // Deben existir exactamente 3 registros únicos: u1 (Usuario), r1 (Reclutador), u2 (Usuario)
  assert.equal(records.length, 3);
  assert.deepEqual(
    records.map(r => ({ rut: r.rut, role: r.role, day: r.firstEntryDayKey })),
    [
      { rut: '11111111-1', role: 'Usuario', day: '2026-11-18' },
      { rut: '33333333-3', role: 'Reclutador', day: '2026-11-20' },
      { rut: '22222222-2', role: 'Usuario', day: '2026-12-02' },
    ]
  );
});

test('buildFirstLoginDashboardData - agrupa correctamente por Día, Semana y Mes', () => {
  // 1. Por Día (serie continua desde 2026-11-18 hasta 2026-12-02 = 15 días)
  const byDay = buildFirstLoginDashboardData(SAMPLE_CANDIDATES, SAMPLE_CLICK_LOGS, [], 'day');
  assert.equal(byDay.totalFirstEntries, 3);
  assert.equal(byDay.totalUsuarios, 2);
  assert.equal(byDay.totalReclutadores, 1);
  assert.equal(byDay.points.length, 15);
  assert.equal(byDay.points[0].bucketKey, '2026-11-18');
  assert.equal(byDay.points[0].usuarios, 1);
  assert.equal(byDay.points[2].bucketKey, '2026-11-20');
  assert.equal(byDay.points[2].reclutadores, 1);
  assert.equal(byDay.points[14].bucketKey, '2026-12-02');
  assert.equal(byDay.points[14].usuarios, 1);
  assert.equal(byDay.points[14].cumulativeTotal, 3);

  // 2. Por Semana (2026-11-18 y 2026-11-20 caen en semana del lunes 2026-11-16; 2026-12-02 en lunes 2026-11-30)
  assert.equal(getWeekStartDayKey('2026-11-18'), '2026-11-16');
  assert.equal(getWeekStartDayKey('2026-11-20'), '2026-11-16');
  assert.equal(getWeekStartDayKey('2026-12-02'), '2026-11-30');

  const byWeek = buildFirstLoginDashboardData(SAMPLE_CANDIDATES, SAMPLE_CLICK_LOGS, [], 'week');
  assert.equal(byWeek.points.length, 3); // 16/11, 23/11 (vacía=0), 30/11
  assert.equal(byWeek.points[0].usuarios, 1);
  assert.equal(byWeek.points[0].reclutadores, 1);
  assert.equal(byWeek.points[0].total, 2);
  assert.equal(byWeek.points[1].total, 0);
  assert.equal(byWeek.points[2].usuarios, 1);
  assert.equal(byWeek.peakPeriodCount, 2);

  // 3. Por Mes (2026-11 y 2026-12)
  const byMonth = buildFirstLoginDashboardData(SAMPLE_CANDIDATES, SAMPLE_CLICK_LOGS, [], 'month');
  assert.equal(byMonth.points.length, 2);
  assert.equal(byMonth.points[0].bucketKey, '2026-11');
  assert.equal(byMonth.points[0].usuarios, 1);
  assert.equal(byMonth.points[0].reclutadores, 1);
  assert.equal(byMonth.points[0].total, 2);
  assert.equal(byMonth.points[1].bucketKey, '2026-12');
  assert.equal(byMonth.points[1].usuarios, 1);
  assert.equal(byMonth.points[1].reclutadores, 0);
  assert.equal(byMonth.points[1].cumulativeTotal, 3);
});

test('firstLoginAnalytics - maneja colecciones nulas/vacías y genera CSV con BOM UTF-8', () => {
  const empty = buildFirstLoginDashboardData(null, undefined, [], 'day');
  assert.equal(empty.totalFirstEntries, 0);
  assert.deepEqual(empty.points, []);
  assert.deepEqual(aggregateFirstEntriesByGranularity(null, 'month'), []);

  const byMonth = buildFirstLoginDashboardData(SAMPLE_CANDIDATES, SAMPLE_CLICK_LOGS, [], 'month');
  const csv = buildFirstEntriesCsv(byMonth.points, 'month');
  assert.equal(csv.startsWith('\uFEFF'), true);
  assert.equal(csv.includes('Mes,Primeros Ingresos Usuarios,Primeros Ingresos Reclutadores'), true);
  assert.equal(csv.includes('Noviembre 2026,1,1,2,2'), true);
  assert.equal(csv.includes('Diciembre 2026,1,0,1,3'), true);
});
