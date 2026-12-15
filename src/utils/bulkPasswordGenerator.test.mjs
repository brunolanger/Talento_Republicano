import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_BULK_PASSWORD_POLICY,
  PASSWORD_CHARSETS,
  ALL_USER_ROLES,
  ALL_ACTIVITY_STATUSES,
  ALL_SEARCH_AUTHORIZATION_STATUSES,
  validateBulkPasswordPolicy,
  extractForbiddenPersonalTokens,
  containsForbiddenPersonalToken,
  generateSafePasswordForUser,
  classifyUserDataActivity,
  enrichCandidatesForBulkPassword,
  filterAndSortBulkCandidates,
  buildBulkCredentialsCsv,
} from './bulkPasswordGenerator.ts';

test('validateBulkPasswordPolicy - valida rangos, conjuntos de caracteres y casos borde', () => {
  assert.equal(validateBulkPasswordPolicy(DEFAULT_BULK_PASSWORD_POLICY), null);
  assert.equal(
    validateBulkPasswordPolicy({
      length: 8,
      includeUppercase: true,
      includeLowercase: false,
      includeNumbers: true,
      includeSpecialChars: false,
    }),
    null
  );

  // Sin ningún tipo de carácter habilitado
  assert.notEqual(
    validateBulkPasswordPolicy({
      length: 12,
      includeUppercase: false,
      includeLowercase: false,
      includeNumbers: false,
      includeSpecialChars: false,
    }),
    null
  );

  // Largo fuera de rango
  assert.notEqual(validateBulkPasswordPolicy({ ...DEFAULT_BULK_PASSWORD_POLICY, length: 5 }), null);
  assert.notEqual(validateBulkPasswordPolicy({ ...DEFAULT_BULK_PASSWORD_POLICY, length: 40 }), null);
  assert.notEqual(validateBulkPasswordPolicy(null), null);
  assert.notEqual(validateBulkPasswordPolicy(undefined), null);
});

test('extractForbiddenPersonalTokens y containsForbiddenPersonalToken - detectan partes de nombre, RUT y correo', () => {
  const tokens = extractForbiddenPersonalTokens({
    rut: '15.486.597-7',
    nombres: 'Alicia María',
    apellidoPaterno: 'Manquilef',
    apellidoMaterno: 'Peña',
    username: 'alicia_admin',
    email: 'alicia.manquilef@republicanos.cl',
  });

  assert.equal(Object.isFrozen(tokens), true);

  // Partes del nombre (incluyendo sin acentos y subcadenas de 3 letras)
  assert.equal(containsForbiddenPersonalToken('Xy9!Ali#82', tokens), true);
  assert.equal(containsForbiddenPersonalToken('Xy9!MARIA#2', tokens), true);
  assert.equal(containsForbiddenPersonalToken('Xy9!pena#2', tokens), true);
  assert.equal(containsForbiddenPersonalToken('Xy9!Manq#2', tokens), true);

  // Partes del RUT (3+ dígitos consecutivos)
  assert.equal(containsForbiddenPersonalToken('Ab!1548#Xy', tokens), true);
  assert.equal(containsForbiddenPersonalToken('Ab!597#Xy', tokens), true);

  // Partes del correo
  assert.equal(containsForbiddenPersonalToken('Ab!repub#9', tokens), true);

  // Contraseña completamente ajena a datos personales
  assert.equal(containsForbiddenPersonalToken('Zx4!Wq7@Kv2$', tokens), false);
});

test('generateSafePasswordForUser - respeta largo, tipos habilitados y nunca usa partes del nombre, RUT o correo', () => {
  const personalInfo = {
    rut: '13961491-7',
    nombres: 'Bruno Alejandro',
    apellidoPaterno: 'Langer',
    apellidoMaterno: 'Ulloa',
    username: 'blanger',
    email: 'blanger@gmail.com',
  };
  const forbiddenTokens = extractForbiddenPersonalTokens(personalInfo);

  // 1. Prueba de estrés con 150 generaciones usando los 4 conjuntos de caracteres
  for (let i = 0; i < 150; i += 1) {
    const pass = generateSafePasswordForUser(DEFAULT_BULK_PASSWORD_POLICY, personalInfo);
    assert.equal(pass.length, 12);
    assert.equal([...pass].some(ch => PASSWORD_CHARSETS.uppercase.includes(ch)), true);
    assert.equal([...pass].some(ch => PASSWORD_CHARSETS.lowercase.includes(ch)), true);
    assert.equal([...pass].some(ch => PASSWORD_CHARSETS.numbers.includes(ch)), true);
    assert.equal([...pass].some(ch => PASSWORD_CHARSETS.special.includes(ch)), true);
    assert.equal(containsForbiddenPersonalToken(pass, forbiddenTokens), false);
  }

  // 2. Solo mayúsculas y números con largo personalizado 16
  const customPass = generateSafePasswordForUser(
    {
      length: 16,
      includeUppercase: true,
      includeLowercase: false,
      includeNumbers: true,
      includeSpecialChars: false,
    },
    personalInfo
  );
  assert.equal(customPass.length, 16);
  assert.equal([...customPass].every(ch => (PASSWORD_CHARSETS.uppercase + PASSWORD_CHARSETS.numbers).includes(ch)), true);
  assert.equal(containsForbiddenPersonalToken(customPass, forbiddenTokens), false);
});

test('classifyUserDataActivity - identifica correctamente Con datos nuevos, Sin datos nuevos y Nunca ingresado', () => {
  // 1. Con datos nuevos (postítulos / experiencias / ficha actualizada / autorización)
  const withCv = classifyUserDataActivity(
    {
      user_id: 'u1',
      user_rut: '11111111-1',
      username: 'user1',
      user_email: 'u1@test.cl',
      rol: 'Usuario',
      acepta: true,
      datosPersonales: {
        rut: '11111111-1',
        nombres: 'Ana',
        apellido_paterno: 'Silva',
        nacionalidad: 'Chilena',
        pais: 'Chile',
        region: 'La Araucanía',
        comuna: 'Temuco',
      },
      postitulos: [{ rut: '11111111-1', pos_pais: 'Chile', pos_institucion: 'U', pos_titulo: 'Ing', pos_area_estudio: 'TI' }],
      experiencias: [],
    },
    { loginCount: 3, lastLoginAt: '2026-12-01T12:00:00.000Z' }
  );
  assert.equal(withCv.status, 'con_datos_nuevos');
  assert.equal(withCv.postitulosCount, 1);
  assert.equal(withCv.loginCount, 3);

  // 2. Sin datos nuevos (ingresó / aceptó términos, pero sin CV ni actualización de ficha)
  const loggedWithoutNewData = classifyUserDataActivity(
    {
      user_id: 'u2',
      user_rut: '22222222-2',
      username: 'user2',
      user_email: 'u2@test.cl',
      rol: 'Reclutador',
      acepta: true,
      created_at: '2026-11-01T10:00:00.000Z',
      user_updated_at: '2026-11-01T10:00:00.000Z',
      datosPersonales: {
        rut: '22222222-2',
        nombres: 'Luis',
        apellido_paterno: 'Soto',
        nacionalidad: 'Chilena',
        pais: 'Chile',
        region: 'La Araucanía',
        comuna: '',
        created_at: '2026-11-01T10:00:00.000Z',
        updated_at: '2026-11-01T10:00:00.000Z',
      },
      postitulos: [],
      experiencias: [],
    },
    { loginCount: 1, lastLoginAt: '2026-12-02T10:00:00.000Z' }
  );
  assert.equal(loggedWithoutNewData.status, 'sin_datos_nuevos');
  assert.equal(loggedWithoutNewData.loginCount, 1);

  // 3. Nunca ingresado (0 ingresos, acepta false, sin postítulos/experiencias, sin updates)
  const neverEntered = classifyUserDataActivity(
    {
      user_id: 'u3',
      user_rut: '33333333-3',
      username: 'candidato',
      user_email: 'u3@test.cl',
      rol: 'Usuario',
      acepta: false,
      created_at: '2026-11-01T10:00:00.000Z',
      user_updated_at: '2026-11-01T10:00:00.000Z',
      datosPersonales: {
        rut: '33333333-3',
        nombres: 'Pedro',
        apellido_paterno: 'Díaz',
        nacionalidad: 'Chilena',
        pais: 'Chile',
        region: 'La Araucanía',
        comuna: '',
        created_at: '2026-11-01T10:00:00.000Z',
        updated_at: '2026-11-01T10:00:00.000Z',
      },
      postitulos: [],
      experiencias: [],
    },
    null
  );
  assert.equal(neverEntered.status, 'nunca_ingresado');
  assert.equal(neverEntered.loginCount, 0);

  // 4. Casos borde: null / undefined
  assert.equal(classifyUserDataActivity(null, null).status, 'nunca_ingresado');
  assert.equal(classifyUserDataActivity(undefined, undefined).status, 'nunca_ingresado');
});

test('filterAndSortBulkCandidates - filtra por múltiples roles/estados y ordena inmutablemente', () => {
  const sampleCandidates = [
    {
      user_id: 'u1',
      user_rut: '19000000-1',
      username: 'carlos',
      user_email: 'carlos@test.cl',
      rol: 'Usuario',
      acepta: false,
      datosPersonales: {
        rut: '19000000-1',
        nombres: 'Carlos',
        apellido_paterno: 'Zúñiga',
        nacionalidad: 'Chilena',
        pais: 'Chile',
        region: 'La Araucanía',
        comuna: '',
      },
      postitulos: [],
      experiencias: [],
    },
    {
      user_id: 'u2',
      user_rut: '8500000-2',
      username: 'ana',
      user_email: 'ana@test.cl',
      rol: 'Reclutador',
      acepta: true,
      datosPersonales: {
        rut: '8500000-2',
        nombres: 'Ana',
        apellido_paterno: 'Bravo',
        nacionalidad: 'Chilena',
        pais: 'Chile',
        region: 'La Araucanía',
        comuna: '',
      },
      postitulos: [],
      experiencias: [],
    },
    {
      user_id: 'u3',
      user_rut: '13961491-7',
      username: 'Admin',
      user_email: 'admin@test.cl',
      rol: 'Administrador',
      acepta: true,
      datosPersonales: {
        rut: '13961491-7',
        nombres: 'Bruno',
        apellido_paterno: 'Langer',
        nacionalidad: 'Chilena',
        pais: 'Chile',
        region: 'La Araucanía',
        comuna: 'Temuco',
        autorizo: true,
      },
      postitulos: [{ rut: '13961491-7', pos_pais: 'Chile', pos_institucion: 'PUC', pos_titulo: 'Mg', pos_area_estudio: 'TI' }],
      experiencias: [],
    },
  ];

  const loginMap = new Map([
    ['8500000-2', { loginCount: 2, lastLoginAt: '2026-12-01T10:00:00.000Z' }],
    ['13961491-7', { loginCount: 5, lastLoginAt: '2026-12-03T10:00:00.000Z' }],
  ]);

  const enriched = enrichCandidatesForBulkPassword(sampleCandidates, loginMap);
  const originalOrderIds = enriched.map(e => e.candidate.user_id);

  // Filtro multi-rol: Reclutador + Usuario
  const byTwoRoles = filterAndSortBulkCandidates(
    enriched,
    { roles: ['Usuario', 'Reclutador'], activityStatuses: ALL_ACTIVITY_STATUSES, searchTerm: '' },
    { field: 'name', direction: 'asc' }
  );
  assert.deepEqual(byTwoRoles.map(e => e.candidate.user_id), ['u2', 'u1']);

  // Filtro por estado: solo nunca_ingresado
  const onlyNeverEntered = filterAndSortBulkCandidates(
    enriched,
    { roles: ALL_USER_ROLES, activityStatuses: ['nunca_ingresado'], searchTerm: '' },
    { field: 'name', direction: 'asc' }
  );
  assert.deepEqual(onlyNeverEntered.map(e => e.candidate.user_id), ['u1']);

  // Ordenamiento numérico por RUT ascendente (8.500.000 < 13.961.491 < 19.000.000)
  const byRutAsc = filterAndSortBulkCandidates(
    enriched,
    { roles: ALL_USER_ROLES, activityStatuses: ALL_ACTIVITY_STATUSES, searchTerm: '' },
    { field: 'rut', direction: 'asc' }
  );
  assert.deepEqual(byRutAsc.map(e => e.candidate.user_id), ['u2', 'u3', 'u1']);

  // Ordenamiento por estado de actividad descendente (nunca_ingresado -> sin_datos_nuevos -> con_datos_nuevos)
  const byStatusDesc = filterAndSortBulkCandidates(
    enriched,
    { roles: ALL_USER_ROLES, activityStatuses: ALL_ACTIVITY_STATUSES, searchTerm: '' },
    { field: 'activity_status', direction: 'desc' }
  );
  assert.deepEqual(byStatusDesc.map(e => e.candidate.user_id), ['u1', 'u2', 'u3']);

  // Filtro por Ficha Autorizada para Búsqueda vs No Autorizada para Búsqueda
  const onlyAuthorized = filterAndSortBulkCandidates(
    enriched,
    {
      roles: ALL_USER_ROLES,
      activityStatuses: ALL_ACTIVITY_STATUSES,
      searchAuthorizationStatuses: ['autorizada'],
      searchTerm: '',
    },
    { field: 'name', direction: 'asc' }
  );
  assert.deepEqual(onlyAuthorized.map(e => e.candidate.user_id), ['u3']);

  const onlyNotAuthorized = filterAndSortBulkCandidates(
    enriched,
    {
      roles: ALL_USER_ROLES,
      activityStatuses: ALL_ACTIVITY_STATUSES,
      searchAuthorizationStatuses: ['no_autorizada'],
      searchTerm: '',
    },
    { field: 'name', direction: 'asc' }
  );
  assert.deepEqual(onlyNotAuthorized.map(e => e.candidate.user_id), ['u2', 'u1']);

  // Ordenamiento por autorización para búsqueda (autorizadas primero)
  const bySearchAuthAsc = filterAndSortBulkCandidates(
    enriched,
    {
      roles: ALL_USER_ROLES,
      activityStatuses: ALL_ACTIVITY_STATUSES,
      searchAuthorizationStatuses: ALL_SEARCH_AUTHORIZATION_STATUSES,
      searchTerm: '',
    },
    { field: 'search_authorization', direction: 'asc' }
  );
  assert.deepEqual(bySearchAuthAsc.map(e => e.candidate.user_id), ['u3', 'u2', 'u1']);

  // Verificar inmutabilidad del arreglo fuente
  assert.deepEqual(enriched.map(e => e.candidate.user_id), originalOrderIds);

  // Casos borde
  assert.deepEqual(
    filterAndSortBulkCandidates(null, { roles: ALL_USER_ROLES, activityStatuses: ALL_ACTIVITY_STATUSES, searchTerm: '' }, { field: 'name', direction: 'asc' }),
    []
  );
});

test('buildBulkCredentialsCsv - genera CSV con BOM UTF-8 y escapa caracteres especiales correctamente', () => {
  const csv = buildBulkCredentialsCsv([
    {
      userId: '1',
      rut: '11111111-1',
      nombre: 'Pérez, "Juan"',
      email: 'juan@test.cl',
      rol: 'Usuario',
      activityStatusLabel: 'Nunca ingresado',
      generatedPassword: 'Zx4!Wq7@Kv2$',
      success: true,
    },
    {
      userId: '2',
      rut: '22222222-2',
      nombre: 'Error User',
      email: 'err@test.cl',
      rol: 'Reclutador',
      activityStatusLabel: 'Sin datos nuevos',
      generatedPassword: 'SHOULD_NOT_APPEAR',
      success: false,
      errorMessage: 'Fallo de red',
    },
  ]);

  assert.equal(csv.startsWith('\uFEFF'), true);
  assert.equal(csv.includes('"Pérez, ""Juan"""'), true);
  assert.equal(csv.includes('Zx4!Wq7@Kv2$'), true);
  assert.equal(csv.includes('SHOULD_NOT_APPEAR'), false);
  assert.equal(csv.includes('Fallo de red'), true);
});
