/**
 * Lógica pura e inmutable para determinar el estado de acción en la vista
 * de Términos y Condiciones (aceptación inicial vs. revocación/rechazo posterior).
 */

export type TermsConsentActionMode = 'accept' | 'reject';

export interface TermsConsentActionState {
  mode: TermsConsentActionMode;
  canSubmit: boolean;
  canInitiateRejection: boolean;
  showRejectionWarning: boolean;
  primaryButtonLabel: string;
}

export interface TermsConsentStateInput {
  initialAccepted: boolean;
  checked: boolean;
  hasRejectHandler: boolean;
  isSubmitting: boolean;
}

/**
 * Resuelve el comportamiento de botones y advertencias según si el usuario ya había
 * aprobado previamente los términos (`initialAccepted`) y el estado actual de la casilla (`checked`).
 */
export function resolveTermsConsentActionState(
  input?: Partial<TermsConsentStateInput> | null
): TermsConsentActionState {
  const initialAccepted = Boolean(input?.initialAccepted);
  const checked = Boolean(input?.checked);
  const hasRejectHandler = Boolean(input?.hasRejectHandler);
  const isSubmitting = Boolean(input?.isSubmitting);

  // Caso 1: Usuario había aprobado antes y ahora desmarca la casilla -> modo rechazo
  if (initialAccepted && !checked && hasRejectHandler) {
    return {
      mode: 'reject',
      canSubmit: !isSubmitting,
      canInitiateRejection: false,
      showRejectionWarning: true,
      primaryButtonLabel: isSubmitting ? 'Registrando Rechazo...' : 'Rechazar y Guardar',
    };
  }

  // Caso 2: Usuario había aprobado antes y sigue marcado -> puede mantener aceptación o iniciar rechazo
  if (initialAccepted && checked) {
    return {
      mode: 'accept',
      canSubmit: !isSubmitting,
      canInitiateRejection: hasRejectHandler && !isSubmitting,
      showRejectionWarning: false,
      primaryButtonLabel: isSubmitting ? 'Procesando y Guardando...' : 'Aceptar y Continuar',
    };
  }

  // Caso 3: Primera aceptación (no había aprobado previamente)
  return {
    mode: 'accept',
    canSubmit: !isSubmitting && checked,
    canInitiateRejection: false,
    showRejectionWarning: false,
    primaryButtonLabel: isSubmitting ? 'Procesando y Guardando...' : 'Aceptar y Continuar',
  };
}
