import test from 'node:test';
import assert from 'node:assert/strict';
import { isProtectedUser } from '../utils/userSecurity.ts';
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
