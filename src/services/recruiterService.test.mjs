import test from 'node:test';
import assert from 'node:assert/strict';
import { isCandidateEligibleForRecruitment } from '../utils/recruitmentEligibility.ts';

test('isCandidateEligibleForRecruitment - candidatos con Declaración de Veracidad y Autorización de Búsqueda son elegibles', () => {
  const candidato = {
    username: 'candidato_completo',
    datosPersonales: {
      rut: '11111111-1',
      nombres: 'Juan',
      apellido_paterno: 'Pérez',
      autorizo: true,
      he_leido: true,
    },
  };
  assert.equal(isCandidateEligibleForRecruitment(candidato), true);
});

test('isCandidateEligibleForRecruitment - de no consentir (falta veracidad o autorizo), NO se visualiza en reclutamiento', () => {
  // 1. Autorizó búsquedas pero NO confirmó declaración de veracidad
  assert.equal(
    isCandidateEligibleForRecruitment({
      username: 'sin_veracidad',
      datosPersonales: { rut: '11111111-1', autorizo: true, he_leido: false },
    }),
    false
  );

  // 2. Confirmó veracidad pero NO autorizó búsquedas
  assert.equal(
    isCandidateEligibleForRecruitment({
      username: 'sin_autorizo_busqueda',
      datosPersonales: { rut: '22222222-2', autorizo: false, he_leido: true },
    }),
    false
  );

  // 3. Ninguno consentido
  assert.equal(
    isCandidateEligibleForRecruitment({
      username: 'rechazo_ambos',
      datosPersonales: { rut: '33333333-3', autorizo: false, he_leido: false },
    }),
    false
  );

  // 4. Campos indefinidos / ausentes
  assert.equal(
    isCandidateEligibleForRecruitment({
      username: 'sin_definir',
      datosPersonales: { rut: '44444444-4' },
    }),
    false
  );

  // 5. Sin ficha de datos personales
  assert.equal(
    isCandidateEligibleForRecruitment({
      username: 'sin_ficha',
      datosPersonales: null,
    }),
    false
  );

  // 6. Objetos nulos o indefinidos
  assert.equal(isCandidateEligibleForRecruitment(null), false);
  assert.equal(isCandidateEligibleForRecruitment(undefined), false);
});
