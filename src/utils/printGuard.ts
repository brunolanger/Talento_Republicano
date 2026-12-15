/**
 * Regla pura para detectar atajos de teclado de impresión del navegador
 * (Ctrl+P, Cmd+P / Windows+P) de forma independiente del sistema operativo.
 */
export interface KeyboardShortcutLike {
  key?: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
}

export const isBlockedPrintShortcut = (event: KeyboardShortcutLike | null | undefined): boolean => {
  if (!event || typeof event.key !== 'string') {
    return false;
  }
  const normalizedKey = event.key.trim().toLowerCase();
  if (normalizedKey !== 'p') {
    return false;
  }
  return Boolean(event.ctrlKey || event.metaKey);
};
