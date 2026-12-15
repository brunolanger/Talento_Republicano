import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveTermsConsentActionState } from './termsConsentState.ts';

test('resolveTermsConsentActionState - primera aceptación exige casilla marcada y no muestra rechazo', () => {
  const unchecked = resolveTermsConsentActionState({
    initialAccepted: false,
    checked: false,
    hasRejectHandler: true,
    isSubmitting: false,
  });
  assert.equal(unchecked.mode, 'accept');
  assert.equal(unchecked.canSubmit, false);
  assert.equal(unchecked.canInitiateRejection, false);
  assert.equal(unchecked.showRejectionWarning, false);

  const checked = resolveTermsConsentActionState({
    initialAccepted: false,
    checked: true,
    hasRejectHandler: true,
    isSubmitting: false,
  });
  assert.equal(checked.mode, 'accept');
  assert.equal(checked.canSubmit, true);
  assert.equal(checked.canInitiateRejection, false);
  assert.equal(checked.primaryButtonLabel, 'Aceptar y Continuar');
});

test('resolveTermsConsentActionState - términos ya aprobados permiten iniciar y confirmar rechazo al desmarcar', () => {
  // Sigue marcado: ofrece botón "Rechazar Términos"
  const stillChecked = resolveTermsConsentActionState({
    initialAccepted: true,
    checked: true,
    hasRejectHandler: true,
    isSubmitting: false,
  });
  assert.equal(stillChecked.mode, 'accept');
  assert.equal(stillChecked.canSubmit, true);
  assert.equal(stillChecked.canInitiateRejection, true);
  assert.equal(stillChecked.showRejectionWarning, false);

  // Desmarcado por usuario que ya había aceptado antes: pasa a modo rechazo con advertencia y botón activo
  const uncheckedRevoke = resolveTermsConsentActionState({
    initialAccepted: true,
    checked: false,
    hasRejectHandler: true,
    isSubmitting: false,
  });
  assert.equal(uncheckedRevoke.mode, 'reject');
  assert.equal(uncheckedRevoke.canSubmit, true);
  assert.equal(uncheckedRevoke.canInitiateRejection, false);
  assert.equal(uncheckedRevoke.showRejectionWarning, true);
  assert.equal(uncheckedRevoke.primaryButtonLabel, 'Rechazar y Guardar');

  // Mientras se envía el rechazo: deshabilita botón y muestra estado de carga
  const submittingRevoke = resolveTermsConsentActionState({
    initialAccepted: true,
    checked: false,
    hasRejectHandler: true,
    isSubmitting: true,
  });
  assert.equal(submittingRevoke.mode, 'reject');
  assert.equal(submittingRevoke.canSubmit, false);
  assert.equal(submittingRevoke.primaryButtonLabel, 'Registrando Rechazo...');
});

test('resolveTermsConsentActionState - maneja entradas nulas o indefinidas sin lanzar excepciones', () => {
  const fromNull = resolveTermsConsentActionState(null);
  assert.equal(fromNull.mode, 'accept');
  assert.equal(fromNull.canSubmit, false);

  const fromUndefined = resolveTermsConsentActionState(undefined);
  assert.equal(fromUndefined.mode, 'accept');
  assert.equal(fromUndefined.canSubmit, false);
});
