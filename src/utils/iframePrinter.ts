/**
 * Wrapper desacoplado para imprimir el CV minimalista desde el documento principal
 * respetando `@page { margin: 0mm !important; }` en navegadores Chromium/Edge/Firefox,
 * lo que suprime por completo encabezados y pies de página con la ruta web (URL).
 *
 * Mientras tanto, `#root` permanece oculto permanentemente bajo `@media print`,
 * garantizando que nunca se imprima la interfaz institucional ni logotipos.
 */

const PRINT_ROOT_ID = 'minimal-cv-print-root';
const PRINTING_BODY_CLASS = 'printing-minimal-cv';

export const printMinimalistCvDocument = (bodyMarkup: string, neutralTitle: string): void => {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    throw new Error('La impresión solo está disponible en el navegador.');
  }

  // Limpiar cualquier contenedor previo residual
  const existing = document.getElementById(PRINT_ROOT_ID);
  if (existing && existing.parentNode) {
    existing.parentNode.removeChild(existing);
  }

  const originalTitle = document.title;
  const printContainer = document.createElement('div');
  printContainer.id = PRINT_ROOT_ID;
  printContainer.setAttribute('aria-hidden', 'true');
  printContainer.innerHTML = bodyMarkup;

  document.body.appendChild(printContainer);
  document.body.classList.add(PRINTING_BODY_CLASS);
  document.title = neutralTitle || 'Currículum Vitae';

  let cleanedUp = false;
  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    document.body.classList.remove(PRINTING_BODY_CLASS);
    document.title = originalTitle;
    if (printContainer.parentNode) {
      printContainer.parentNode.removeChild(printContainer);
    }
  };

  window.addEventListener('afterprint', cleanup, { once: true });

  try {
    window.print();
  } catch (err) {
    cleanup();
    throw err;
  } finally {
    // Respaldo en navegadores que no disparan afterprint al cerrar el diálogo
    setTimeout(cleanup, 60000);
  }
};
