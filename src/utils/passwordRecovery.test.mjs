import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidRecoveryTokenFormat,
  extractResetTokenFromSearch,
  evaluateRecoveryPasswordStrength,
  getInvalidTokenReasonMessage,
} from './passwordRecovery.ts';

test('isValidRecoveryTokenFormat - valida estrictamente tokens hexadecimales de 256 bits (64 caracteres)', () => {
  const validLower = 'a'.repeat(64);
  const validMixed = '0123456789abcdefABCDEF'.repeat(2) + '0123456789abcdef0123';
  assert.equal(validMixed.length, 64);

  assert.equal(isValidRecoveryTokenFormat(validLower), true);
  assert.equal(isValidRecoveryTokenFormat(validMixed), true);
  assert.equal(isValidRecoveryTokenFormat('  ' + validLower + '  '), true);

  // Casos inválidos y borde
  assert.equal(isValidRecoveryTokenFormat('a'.repeat(63)), false);
  assert.equal(isValidRecoveryTokenFormat('a'.repeat(65)), false);
  assert.equal(isValidRecoveryTokenFormat('g'.repeat(64)), false);
  assert.equal(isValidRecoveryTokenFormat(''), false);
  assert.equal(isValidRecoveryTokenFormat(null), false);
  assert.equal(isValidRecoveryTokenFormat(undefined), false);
});

test('extractResetTokenFromSearch - extrae y normaliza el token desde el query string', () => {
  const token = 'ABCDEF0123456789'.repeat(4);
  assert.equal(extractResetTokenFromSearch(`?reset_token=${token}&foo=bar`), token.toLowerCase());
  assert.equal(extractResetTokenFromSearch(`reset_token=${token}`), token.toLowerCase());

  // Tokens malformados o ausentes
  assert.equal(extractResetTokenFromSearch('?reset_token=corto123'), null);
  assert.equal(extractResetTokenFromSearch('?other=123'), null);
  assert.equal(extractResetTokenFromSearch(''), null);
  assert.equal(extractResetTokenFromSearch(null), null);
});

test('evaluateRecoveryPasswordStrength - valida fortaleza mínima OWASP y confirmación', () => {
  const strong = evaluateRecoveryPasswordStrength('Clave#2026!', 'Clave#2026!');
  assert.equal(strong.allRulesPassed, true);
  assert.equal(strong.matchesConfirmation, true);
  assert.equal(strong.isValid, true);
  assert.equal(strong.errorMessage, null);

  // Contraseñas no coinciden
  const mismatch = evaluateRecoveryPasswordStrength('Clave#2026!', 'OtraClave#2026!');
  assert.equal(mismatch.allRulesPassed, true);
  assert.equal(mismatch.matchesConfirmation, false);
  assert.equal(mismatch.isValid, false);
  assert.notEqual(mismatch.errorMessage, null);

  // Falta carácter especial
  const noSpecial = evaluateRecoveryPasswordStrength('Clave2026', 'Clave2026');
  assert.equal(noSpecial.allRulesPassed, false);
  assert.equal(noSpecial.isValid, false);

  // Muy corta
  const tooShort = evaluateRecoveryPasswordStrength('Ab1!xy', 'Ab1!xy');
  assert.equal(tooShort.allRulesPassed, false);
  assert.equal(tooShort.isValid, false);

  // Casos borde
  assert.equal(evaluateRecoveryPasswordStrength(null, null).isValid, false);
  assert.equal(evaluateRecoveryPasswordStrength('', '').isValid, false);
});

test('getInvalidTokenReasonMessage - entrega mensajes claros según motivo de invalidez', () => {
  assert.equal(getInvalidTokenReasonMessage('expired').includes('expirado'), true);
  assert.equal(getInvalidTokenReasonMessage('used').includes('utilizado'), true);
  assert.equal(getInvalidTokenReasonMessage('invalid').includes('no es válido'), true);
  assert.equal(getInvalidTokenReasonMessage(null).includes('no es válido'), true);
});
