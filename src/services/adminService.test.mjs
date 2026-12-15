import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isProtectedUser,
  isPrivilegedAdmin,
  isStatisticsAdmin,
  isPasswordAdmin,
  isBulkPasswordAdmin,
  isDatabaseBackupAdmin,
  canModifyPersonalData,
  PRIVILEGED_ADMIN_RUTS,
} from '../utils/userSecurity.ts';
import { normalizeRole, isRecruiter, isAdmin, isCandidateOnlyUser } from '../utils/roleUtils.ts';

test('isProtectedUser - identifica correctamente al usuario protegido blanger', () => {
  // 1. Por username exacto (variaciones de mayúsculas/minúsculas y espacios)
  assert.equal(isProtectedUser({ username: 'blanger' }), true);
  assert.equal(isProtectedUser({ username: 'BLANGER' }), true);
  assert.equal(isProtectedUser({ username: '  blanger  ' }), true);

  // 2. Por correo electrónico
  assert.equal(isProtectedUser({ username: 'otro_user', user_email: 'blanger@gmail.com' }), true);
  assert.equal(isProtectedUser({ username: 'otro_user', email: 'BLANGER@GMAIL.COM' }), true);

  // 3. Por RUN (13.961.491-7 en distintos formatos)
  assert.equal(isProtectedUser({ username: 'otro_user', rut: '13961491-7' }), true);
  assert.equal(isProtectedUser({ username: 'otro_user', rut: '13.961.491-7' }), true);
  assert.equal(isProtectedUser({ username: 'otro_user', datosPersonales: { rut: '13961491-7' } }), true);
  assert.equal(isProtectedUser({ username: 'otro_user', datosPersonales: { rut: '13.961.491-7' } }), true);
});

test('isProtectedUser - permite candidatos regulares no protegidos', () => {
  assert.equal(isProtectedUser({ username: 'candidato1', user_email: 'candidato1@test.cl' }), false);
  assert.equal(isProtectedUser({ username: 'carolina_matthei', user_email: 'candidato2@test.cl', rut: '16452890-1' }), false);
  assert.equal(isProtectedUser({ username: 'admin', user_email: 'admin@local.test' }), false);
});

test('isProtectedUser - maneja datos nulos, vacíos o indefinidos de forma segura sin excepciones', () => {
  assert.equal(isProtectedUser(null), false);
  assert.equal(isProtectedUser(undefined), false);
  assert.equal(isProtectedUser({}), false);
  assert.equal(isProtectedUser({ username: '', user_email: '', datosPersonales: null }), false);
  assert.equal(isProtectedUser({ username: undefined, user_email: undefined, datosPersonales: undefined }), false);
});

test('roleUtils - normaliza correctamente variaciones de rol y evalúa permisos', () => {
  assert.equal(normalizeRole('Reclutador'), 'Reclutador');
  assert.equal(normalizeRole('reclutador'), 'Reclutador');
  assert.equal(normalizeRole(' RECLUTADOR '), 'Reclutador');
  assert.equal(normalizeRole('Administrador'), 'Administrador');
  assert.equal(normalizeRole('administrador'), 'Administrador');
  assert.equal(normalizeRole('usuario'), 'Usuario');
  assert.equal(normalizeRole(''), 'Usuario');
  assert.equal(normalizeRole(null), 'Usuario');
  assert.equal(normalizeRole(undefined), 'Usuario');

  // isRecruiter
  assert.equal(isRecruiter('Reclutador'), true);
  assert.equal(isRecruiter('reclutador'), true);
  assert.equal(isRecruiter('Usuario'), false);

  // isCandidateOnlyUser - Reclutador NUNCA debe ser tratado como candidato único
  assert.equal(isCandidateOnlyUser({ rol: 'Reclutador' }), false);
  assert.equal(isCandidateOnlyUser({ rol: 'reclutador' }), false);
  assert.equal(isCandidateOnlyUser({ rol: 'Administrador' }), false);
  assert.equal(isCandidateOnlyUser({ rol: 'Usuario' }), true);
  assert.equal(isCandidateOnlyUser(null), true);
});

test('isPrivilegedAdmin - autoriza exclusivamente a Administradores 13961491-7 y 15486597-7 con lista inmutable', () => {
  // Inmutabilidad de la lista de RUNs autorizados
  assert.equal(Object.isFrozen(PRIVILEGED_ADMIN_RUTS), true);
  assert.equal(PRIVILEGED_ADMIN_RUTS.includes('139614917'), true);
  assert.equal(PRIVILEGED_ADMIN_RUTS.includes('154865977'), true);

  // Autorizados: ambos RUN en distintos formatos
  assert.equal(isPrivilegedAdmin({ rol: 'Administrador', rut: '13961491-7' }), true);
  assert.equal(isPrivilegedAdmin({ rol: 'Administrador', rut: '15486597-7' }), true);
  assert.equal(isPrivilegedAdmin({ rol: 'Administrador', rut: '15.486.597-7' }), true);
  assert.equal(isPrivilegedAdmin({ rol: 'administrador', rut: '154865977' }), true);
  assert.equal(isPrivilegedAdmin({ rol: 'ADMINISTRADOR', datosPersonales: { rut: '15486597-7' } }), true);

  // Denegados: rol no Administrador con RUN autorizado
  assert.equal(isPrivilegedAdmin({ rol: 'Usuario', rut: '15486597-7' }), false);
  assert.equal(isPrivilegedAdmin({ rol: 'Reclutador', rut: '15486597-7' }), false);

  // Denegados: otros administradores y casos borde
  assert.equal(isPrivilegedAdmin({ rol: 'Administrador', rut: '11111111-1' }), false);
  assert.equal(isPrivilegedAdmin({ rol: 'Administrador', rut: '' }), false);
  assert.equal(isPrivilegedAdmin(null), false);
  assert.equal(isPrivilegedAdmin(undefined), false);
  assert.equal(isPrivilegedAdmin({}), false);
});

test('isStatisticsAdmin - permite acceso a Administradores con RUT 13961491-7 y 15486597-7', () => {
  // 1. Casos afirmativos: Administrador con RUN 13961491-7 o 15486597-7 (en distintos formatos)
  assert.equal(isStatisticsAdmin({ rol: 'Administrador', rut: '13961491-7' }), true);
  assert.equal(isStatisticsAdmin({ rol: 'Administrador', rut: '13.961.491-7' }), true);
  assert.equal(isStatisticsAdmin({ rol: 'administrador', rut: '139614917' }), true);
  assert.equal(isStatisticsAdmin({ rol: 'ADMINISTRADOR', datosPersonales: { rut: '13961491-7' } }), true);

  assert.equal(isStatisticsAdmin({ rol: 'Administrador', rut: '15486597-7' }), true);
  assert.equal(isStatisticsAdmin({ rol: 'Administrador', rut: '15.486.597-7' }), true);
  assert.equal(isStatisticsAdmin({ rol: 'administrador', rut: '154865977' }), true);
  assert.equal(isStatisticsAdmin({ rol: 'ADMINISTRADOR', datosPersonales: { rut: '15486597-7' } }), true);

  // 2. Mismo RUT pero rol no Administrador (denegado)
  assert.equal(isStatisticsAdmin({ rol: 'Usuario', rut: '13961491-7' }), false);
  assert.equal(isStatisticsAdmin({ rol: 'Reclutador', rut: '13961491-7' }), false);
  assert.equal(isStatisticsAdmin({ rol: 'Usuario', rut: '15486597-7' }), false);
  assert.equal(isStatisticsAdmin({ rol: 'Reclutador', rut: '15486597-7' }), false);

  // 3. Administrador pero con otro RUT (denegado)
  assert.equal(isStatisticsAdmin({ rol: 'Administrador', rut: '11111111-1' }), false);
  assert.equal(isStatisticsAdmin({ rol: 'Administrador', rut: '22222222-2' }), false);
  assert.equal(isStatisticsAdmin({ rol: 'Administrador', rut: '' }), false);

  // 4. Casos borde: null, undefined, objetos vacíos
  assert.equal(isStatisticsAdmin(null), false);
  assert.equal(isStatisticsAdmin(undefined), false);
  assert.equal(isStatisticsAdmin({}), false);
});

test('canModifyPersonalData - activa la opción de modificar para todos los perfiles administrador, candidato y reclutador', () => {
  // 1. Perfiles Administrador -> activo
  assert.equal(canModifyPersonalData({ rol: 'Administrador', username: 'admin' }), true);
  assert.equal(canModifyPersonalData({ rol: 'administrador', username: 'superadmin' }), true);
  assert.equal(canModifyPersonalData({ rol: ' ADMINISTRADOR ', username: 'admin_test' }), true);
  assert.equal(canModifyPersonalData({ username: 'blanger', rol: 'Administrador', rut: '13961491-7' }), true);

  // 2. Perfiles Candidato (Usuario) -> activo
  assert.equal(canModifyPersonalData({ rol: 'Usuario', username: 'candidato1' }), true);
  assert.equal(canModifyPersonalData({ rol: 'usuario', username: 'juan_perez' }), true);

  // 3. Perfiles Reclutador -> activo
  assert.equal(canModifyPersonalData({ rol: 'Reclutador', username: 'reclutador1' }), true);
  assert.equal(canModifyPersonalData({ rol: 'reclutador', username: 'maria_reclutadora' }), true);

  // 4. Casos borde: null, undefined
  assert.equal(canModifyPersonalData(null), false);
  assert.equal(canModifyPersonalData(undefined), false);
});

test('isPasswordAdmin - autoriza exclusivamente a los administradores con RUN 13961491-7 y 15486597-7', () => {
  // 1. Autorizados: Administradores con RUN 13961491-7 y 15486597-7
  assert.equal(isPasswordAdmin({ rol: 'Administrador', rut: '13961491-7' }), true);
  assert.equal(isPasswordAdmin({ rol: 'Administrador', rut: '13.961.491-7' }), true);
  assert.equal(isPasswordAdmin({ rol: 'administrador', rut: '139614917' }), true);
  assert.equal(isPasswordAdmin({ rol: 'ADMINISTRADOR', datosPersonales: { rut: '13961491-7' } }), true);

  assert.equal(isPasswordAdmin({ rol: 'Administrador', rut: '15486597-7' }), true);
  assert.equal(isPasswordAdmin({ rol: 'Administrador', rut: '15.486.597-7' }), true);
  assert.equal(isPasswordAdmin({ rol: 'administrador', rut: '154865977' }), true);
  assert.equal(isPasswordAdmin({ rol: 'ADMINISTRADOR', datosPersonales: { rut: '15486597-7' } }), true);

  // 2. Denegado: Mismo RUN pero rol de Usuario o Reclutador
  assert.equal(isPasswordAdmin({ rol: 'Usuario', rut: '13961491-7' }), false);
  assert.equal(isPasswordAdmin({ rol: 'Reclutador', rut: '13961491-7' }), false);
  assert.equal(isPasswordAdmin({ rol: 'Usuario', rut: '15486597-7' }), false);
  assert.equal(isPasswordAdmin({ rol: 'Reclutador', rut: '15486597-7' }), false);

  // 3. Denegado: Otro administrador con RUN diferente
  assert.equal(isPasswordAdmin({ rol: 'Administrador', rut: '11111111-1' }), false);
  assert.equal(isPasswordAdmin({ rol: 'Administrador', rut: '12772310-9' }), false);
  assert.equal(isPasswordAdmin({ rol: 'Administrador', rut: '' }), false);

  // 4. Casos borde
  assert.equal(isPasswordAdmin(null), false);
  assert.equal(isPasswordAdmin(undefined), false);
  assert.equal(isPasswordAdmin({}), false);
});

test('isDatabaseBackupAdmin - autoriza exclusivamente a los administradores con RUN 13961491-7 y 15486597-7', () => {
  // 1. Autorizados: Administradores con RUN 13961491-7 y 15486597-7 en distintos formatos
  assert.equal(isDatabaseBackupAdmin({ rol: 'Administrador', rut: '13961491-7' }), true);
  assert.equal(isDatabaseBackupAdmin({ rol: 'Administrador', rut: '13.961.491-7' }), true);
  assert.equal(isDatabaseBackupAdmin({ rol: 'administrador', rut: '139614917' }), true);
  assert.equal(isDatabaseBackupAdmin({ rol: 'ADMINISTRADOR', datosPersonales: { rut: '13961491-7' } }), true);

  assert.equal(isDatabaseBackupAdmin({ rol: 'Administrador', rut: '15486597-7' }), true);
  assert.equal(isDatabaseBackupAdmin({ rol: 'Administrador', rut: '15.486.597-7' }), true);
  assert.equal(isDatabaseBackupAdmin({ rol: 'administrador', rut: '154865977' }), true);
  assert.equal(isDatabaseBackupAdmin({ rol: 'ADMINISTRADOR', datosPersonales: { rut: '15486597-7' } }), true);

  // 2. Denegado: Mismo RUN pero rol distinto de Administrador
  assert.equal(isDatabaseBackupAdmin({ rol: 'Usuario', rut: '13961491-7' }), false);
  assert.equal(isDatabaseBackupAdmin({ rol: 'Reclutador', rut: '13961491-7' }), false);
  assert.equal(isDatabaseBackupAdmin({ rol: 'Usuario', rut: '15486597-7' }), false);
  assert.equal(isDatabaseBackupAdmin({ rol: 'Reclutador', rut: '15486597-7' }), false);

  // 3. Denegado: Otros administradores con RUN diferente
  assert.equal(isDatabaseBackupAdmin({ rol: 'Administrador', rut: '11111111-1' }), false);
  assert.equal(isDatabaseBackupAdmin({ rol: 'Administrador', rut: '12772310-9' }), false);
  assert.equal(isDatabaseBackupAdmin({ rol: 'Administrador', rut: '' }), false);

  // 4. Casos borde
  assert.equal(isDatabaseBackupAdmin(null), false);
  assert.equal(isDatabaseBackupAdmin(undefined), false);
  assert.equal(isDatabaseBackupAdmin({}), false);
});

test('isBulkPasswordAdmin - autoriza exclusivamente al administrador con RUN 13961491-7', () => {
  // 1. Autorizado: Administrador con RUN 13961491-7 en distintos formatos
  assert.equal(isBulkPasswordAdmin({ rol: 'Administrador', rut: '13961491-7' }), true);
  assert.equal(isBulkPasswordAdmin({ rol: 'Administrador', rut: '13.961.491-7' }), true);
  assert.equal(isBulkPasswordAdmin({ rol: 'administrador', rut: '139614917' }), true);
  assert.equal(isBulkPasswordAdmin({ rol: 'ADMINISTRADOR', datosPersonales: { rut: '13961491-7' } }), true);

  // 2. Denegado: Otros administradores, incluido 15486597-7
  assert.equal(isBulkPasswordAdmin({ rol: 'Administrador', rut: '15486597-7' }), false);
  assert.equal(isBulkPasswordAdmin({ rol: 'Administrador', rut: '15.486.597-7' }), false);
  assert.equal(isBulkPasswordAdmin({ rol: 'Administrador', rut: '11111111-1' }), false);
  assert.equal(isBulkPasswordAdmin({ rol: 'Administrador', rut: '' }), false);

  // 3. Denegado: Mismo RUN 13961491-7 con rol distinto de Administrador
  assert.equal(isBulkPasswordAdmin({ rol: 'Usuario', rut: '13961491-7' }), false);
  assert.equal(isBulkPasswordAdmin({ rol: 'Reclutador', rut: '13961491-7' }), false);

  // 4. Casos borde
  assert.equal(isBulkPasswordAdmin(null), false);
  assert.equal(isBulkPasswordAdmin(undefined), false);
  assert.equal(isBulkPasswordAdmin({}), false);
});
