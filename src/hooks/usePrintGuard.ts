import { useEffect } from 'react';
import { isBlockedPrintShortcut } from '../utils/printGuard';

/**
 * Hook global que intercepta atajos de impresión del navegador (Ctrl+P, Cmd+P, Win+P)
 * y notifica al usuario para que utilice el formato minimalista desde "Mi Ficha".
 */
export const usePrintGuard = (onBlockedPrint?: () => void): void => {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isBlockedPrintShortcut(event)) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      if (typeof event.stopImmediatePropagation === 'function') {
        event.stopImmediatePropagation();
      }
      if (onBlockedPrint) {
        onBlockedPrint();
      }
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => {
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
    };
  }, [onBlockedPrint]);
};
