import test from 'node:test';
import assert from 'node:assert/strict';
import { isCandidateEligibleForRecruitment } from '../utils/recruitmentEligibility.ts';

test('isCandidateEligibleForRecruitment - candidatos con autorizo === true son elegibles', () => {
  const candidato = {
    username: 'candidato_autorizado',
    datosPersonales: {
      rut: '11111111-1',
      nombres: 'Juan',
      apellido_paterno: 'Pérez',
      autorizo: true,
    },
  };
  assert.equal(isCandidateEligibleForRecruitment(candidato), true);
});

test('isCandidateEligibleForRecruitment - de no consentir (autorizo false/undefined/null), NO se visualiza en reclutamiento', () => {
  // 1. autorizo es false
  assert.equal(
    isCandidateEligibleForRecruitment({
      username: 'rechazo_consentimiento',
      datosPersonales: { rut: '22222222-2', autorizo: false },
    }),
    false
  );

  // 2. autorizo es undefined
  assert.equal(
    isCandidateEligibleForRecruitment({
      username: 'sin_definir',
      datosPersonales: { rut: '33333333-3' },
    }),
    false
  );

  // 3. autorizo es null
  assert.equal(
    isCandidateEligibleForRecruitment({
      username: 'null_autorizo',
      datosPersonales: { rut: '44444444-4', autorizo: null },
    }),
    false
  );

  // 4. sin datos personales
  assert.equal(
    isCandidateEligibleForRecruitment({
      username: 'sin_ficha',
      datosPersonales: null,
    }),
    false
  );

  // 5. objeto nulo o indefinido
  assert.equal(isCandidateEligibleForRecruitment(null), false);
  assert.equal(isCandidateEligibleForRecruitment(undefined), false);
});
