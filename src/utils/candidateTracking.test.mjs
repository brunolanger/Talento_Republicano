import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateClickLogs,
  calculateOverallClickMetrics,
  isUserLoginAuditEntry,
  isAccountCreationAuditEntry,
  USER_LOGIN_MARKER_ROLE,
  ACCOUNT_CREATED_MARKER_ROLE,
} from './trackingCalculations.ts';

test('calculateOverallClickMetrics - calcula totales, promedios e ingresos de usuarios correctamente', () => {
  const summaries = [
    {
      rut: '14567890-0',
      nombreCompleto: 'Gonzalo Pérez',
      totalClicks: 5,
      ultimaFechaClick: '2026-11-16T15:00:00Z',
      primerClick: '2026-11-16T10:00:00Z',
      uniqueRecruitersCount: 2,
      clicksByRecruiter: [
        { reclutadorUsername: 'Reclutador1', reclutadorRut: '22222222-2', count: 3, lastClick: '2026-11-16T15:00:00Z' },
        { reclutadorUsername: 'Reclutador2', reclutadorRut: '33333333-3', count: 2, lastClick: '2026-11-16T14:00:00Z' },
      ],
      logs: [],
      totalUserLogins: 4,
      ultimaFechaIngreso: '2026-12-03T12:00:00Z',
      loginLogs: [],
    },
    {
      rut: '16452890-1',
      nombreCompleto: 'Carolina Matthei',
      totalClicks: 3,
      ultimaFechaClick: '2026-11-16T16:00:00Z',
      primerClick: '2026-11-16T12:00:00Z',
      uniqueRecruitersCount: 1,
      clicksByRecruiter: [
        { reclutadorUsername: 'Reclutador1', reclutadorRut: '22222222-2', count: 3, lastClick: '2026-11-16T16:00:00Z' },
      ],
      logs: [],
      totalUserLogins: 2,
      ultimaFechaIngreso: '2026-12-03T11:00:00Z',
      loginLogs: [],
    },
  ];

  const metrics = calculateOverallClickMetrics(summaries);

  assert.equal(metrics.totalClicks, 8);
  assert.equal(metrics.totalCandidatesViewed, 2);
  assert.equal(metrics.totalActiveRecruiters, 2); // Reclutador1 y Reclutador2
  assert.equal(metrics.avgClicksPerCandidate, 4); // 8 / 2 = 4
  assert.equal(metrics.totalUserLogins, 6); // 4 + 2 = 6
});

test('calculateOverallClickMetrics - maneja colecciones vacías o nulas', () => {
  assert.deepEqual(calculateOverallClickMetrics([]), {
    totalClicks: 0,
    totalCandidatesViewed: 0,
    totalActiveRecruiters: 0,
    avgClicksPerCandidate: 0,
    totalUserLogins: 0,
  });
  assert.deepEqual(calculateOverallClickMetrics(null), {
    totalClicks: 0,
    totalCandidatesViewed: 0,
    totalActiveRecruiters: 0,
    avgClicksPerCandidate: 0,
    totalUserLogins: 0,
  });
});

test('aggregateClickLogs - consolida logs individuales por candidato y reclutador', () => {
  const logs = [
    {
      candidato_rut: '14567890-0',
      candidato_nombre: 'Gonzalo Pérez',
      reclutador_username: 'Reclutador Uno',
      reclutador_rut: '22222222-2',
      created_at: '2026-11-16T10:00:00Z',
    },
    {
      candidato_rut: '14567890-0',
      candidato_nombre: 'Gonzalo Pérez',
      reclutador_username: 'Reclutador Uno',
      reclutador_rut: '22222222-2',
      created_at: '2026-11-16T12:00:00Z',
    },
    {
      candidato_rut: '14567890-0',
      candidato_nombre: 'Gonzalo Pérez',
      reclutador_username: 'Reclutador Dos',
      reclutador_rut: '33333333-3',
      created_at: '2026-11-16T14:00:00Z',
    },
    {
      candidato_rut: '16452890-1',
      candidato_nombre: 'Carolina Matthei',
      reclutador_username: 'Reclutador Uno',
      reclutador_rut: '22222222-2',
      created_at: '2026-11-16T15:00:00Z',
    },
  ];

  const summaries = aggregateClickLogs(logs);

  assert.equal(summaries.length, 2);

  // El más clickeado es Gonzalo Pérez (3 clics)
  const gonzalo = summaries[0];
  assert.equal(gonzalo.rut, '14567890-0');
  assert.equal(gonzalo.totalClicks, 3);
  assert.equal(gonzalo.uniqueRecruitersCount, 2);
  assert.equal(gonzalo.ultimaFechaClick, '2026-11-16T14:00:00Z');
  assert.equal(gonzalo.primerClick, '2026-11-16T10:00:00Z');
  assert.equal(gonzalo.totalUserLogins, 0);

  // Carolina Matthei (1 clic)
  const carolina = summaries[1];
  assert.equal(carolina.rut, '16452890-1');
  assert.equal(carolina.totalClicks, 1);
  assert.equal(carolina.uniqueRecruitersCount, 1);
  assert.equal(carolina.totalUserLogins, 0);
});

test('aggregateClickLogs - separa ingresos de usuario marcados con USER_LOGIN y los combina con usuarios_ingresos_log', () => {
  const clickLogs = [
    {
      id: 'clk-1',
      candidato_rut: '12772310-9',
      candidato_nombre: 'CRISTIAN CHAVEZ',
      reclutador_username: 'Reclutador Uno',
      reclutador_rut: '22222222-2',
      reclutador_rol: 'Reclutador',
      created_at: '2026-11-18T11:35:00Z',
    },
    {
      id: 'lgn-fallback-1',
      candidato_rut: '12772310-9',
      candidato_nombre: 'CRISTIAN CHAVEZ',
      reclutador_username: 'candidato',
      reclutador_rut: '12772310-9',
      reclutador_rol: USER_LOGIN_MARKER_ROLE,
      created_at: '2026-12-01T09:00:00Z',
    },
    {
      id: 'lgn-only-user',
      candidato_rut: '19000000-1',
      candidato_nombre: 'USUARIO SOLO INGRESO',
      reclutador_username: 'usuario_solo',
      reclutador_rut: '19000000-1',
      reclutador_rol: USER_LOGIN_MARKER_ROLE,
      created_at: '2026-12-03T15:00:00Z',
    },
  ];

  const dedicatedLoginLogs = [
    {
      id: 'lgn-dedicated-1',
      usuario_rut: '12772310-9',
      usuario_username: 'candidato',
      usuario_email: 'cristian@test.cl',
      created_at: '2026-12-03T10:30:00Z',
    },
  ];

  assert.equal(isUserLoginAuditEntry(clickLogs[0]), false);
  assert.equal(isUserLoginAuditEntry(clickLogs[1]), true);

  const candidatesMap = new Map([
    ['12772310-9', 'CRISTIAN ALEXIS CHAVEZ ILLANES'],
    ['19000000-1', 'MARIA GONZALEZ'],
  ]);

  const summaries = aggregateClickLogs(clickLogs, candidatesMap, dedicatedLoginLogs);

  assert.equal(summaries.length, 2);

  // 1. Cristian: 1 clic de reclutador (NO contaminado por USER_LOGIN) y 2 ingresos propios
  const cristian = summaries[0];
  assert.equal(cristian.rut, '12772310-9');
  assert.equal(cristian.nombreCompleto, 'CRISTIAN ALEXIS CHAVEZ ILLANES');
  assert.equal(cristian.totalClicks, 1);
  assert.equal(cristian.uniqueRecruitersCount, 1);
  assert.equal(cristian.totalUserLogins, 2);
  assert.equal(cristian.ultimaFechaIngreso, '2026-12-03T10:30:00Z');
  assert.equal(cristian.loginLogs.length, 2);

  // 2. María: 0 clics de reclutador, 1 ingreso propio
  const maria = summaries[1];
  assert.equal(maria.rut, '19000000-1');
  assert.equal(maria.nombreCompleto, 'MARIA GONZALEZ');
  assert.equal(maria.totalClicks, 0);
  assert.equal(maria.ultimaFechaClick, '');
  assert.equal(maria.totalUserLogins, 1);
  assert.equal(maria.ultimaFechaIngreso, '2026-12-03T15:00:00Z');

  // Métricas globales: solo 1 candidato visto por reclutadores, 3 ingresos de usuarios totales
  const metrics = calculateOverallClickMetrics(summaries);
  assert.equal(metrics.totalClicks, 1);
  assert.equal(metrics.totalCandidatesViewed, 1);
  assert.equal(metrics.avgClicksPerCandidate, 1);
  assert.equal(metrics.totalUserLogins, 3);
});

test('aggregateClickLogs - resuelve administrador creador de cuenta desde auditoría ACCOUNT_CREATED y creatorsMap sin alterar clics ni ingresos', () => {
  const clickLogs = [
    {
      id: 'clk-1',
      candidato_rut: '12772310-9',
      candidato_nombre: 'CRISTIAN CHAVEZ',
      reclutador_username: 'Reclutador Uno',
      reclutador_rut: '22222222-2',
      reclutador_rol: 'Reclutador',
      created_at: '2026-11-18T11:35:00Z',
    },
    {
      id: 'acc-created-1',
      candidato_rut: '12772310-9',
      candidato_nombre: 'CRISTIAN CHAVEZ',
      reclutador_id: 'admin-uuid-1',
      reclutador_rut: '13961491-7',
      reclutador_username: 'Admin',
      reclutador_email: 'blanger@gmail.com',
      reclutador_rol: ACCOUNT_CREATED_MARKER_ROLE,
      created_at: '2026-11-15T10:00:00Z',
    },
    {
      id: 'clk-legacy',
      candidato_rut: '15486597-7',
      candidato_nombre: 'ALICIA MANQUILEF',
      reclutador_username: 'Reclutador Dos',
      reclutador_rut: '33333333-3',
      reclutador_rol: 'Reclutador',
      created_at: '2026-11-26T16:56:00Z',
    },
  ];

  assert.equal(isAccountCreationAuditEntry(clickLogs[0]), false);
  assert.equal(isAccountCreationAuditEntry(clickLogs[1]), true);

  const candidatesMap = new Map([
    ['12772310-9', 'CRISTIAN ALEXIS CHAVEZ ILLANES'],
    ['15486597-7', 'ALICIA BEATRIZ MANQUILEF HUICHAQUEO'],
    ['13961491-7', 'BRUNO ALEJANDRO LANGER ULLOA'],
    ['11111111-1', 'ADMIN SECUNDARIO'],
  ]);

  const creatorsMap = new Map([
    [
      '15486597-7',
      {
        adminId: 'admin-uuid-2',
        adminRut: '11111111-1',
        adminUsername: 'Admin2',
        adminEmail: 'admin2@test.cl',
        createdAt: '2026-11-01T08:00:00Z',
      },
    ],
  ]);

  const summaries = aggregateClickLogs(clickLogs, candidatesMap, [], creatorsMap);

  assert.equal(summaries.length, 2);

  // 1. Cristian: resuelto desde ACCOUNT_CREATED, enriquecido con nombre completo de Bruno Langer
  const cristian = summaries.find(s => s.rut === '12772310-9');
  assert.ok(cristian);
  assert.equal(cristian.totalClicks, 1);
  assert.equal(cristian.totalUserLogins, 0);
  assert.deepEqual(cristian.createdByAdmin, {
    adminId: 'admin-uuid-1',
    adminRut: '13961491-7',
    adminUsername: 'Admin',
    adminFullName: 'BRUNO ALEJANDRO LANGER ULLOA',
    adminEmail: 'blanger@gmail.com',
    createdAt: '2026-11-15T10:00:00Z',
  });

  // 2. Alicia: resuelto desde fallback creatorsMap (perfiles_usuarios.created_by_*)
  const alicia = summaries.find(s => s.rut === '15486597-7');
  assert.ok(alicia);
  assert.equal(alicia.totalClicks, 1);
  assert.equal(alicia.createdByAdmin?.adminFullName, 'ADMIN SECUNDARIO');
  assert.equal(alicia.createdByAdmin?.adminRut, '11111111-1');
});
