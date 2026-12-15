/**
 * Wrapper desacoplado para disparar descargas de archivos en el navegador.
 * Aísla las dependencias directas de las APIs del DOM (Blob, URL, HTMLAnchorElement).
 */

const triggerBlobDownload = (content: string, filename: string, mimeType: string): void => {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    throw new Error('La descarga de archivos solo está disponible en un entorno de navegador.');
  }

  const blob = new Blob([content], { type: mimeType });
  const objectUrl = URL.createObjectURL(blob);

  try {
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = filename;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  } finally {
    // Liberar memoria del objeto temporal de inmediato tras iniciar la descarga
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
};

export const downloadJsonFile = (jsonContent: string, filename: string): void => {
  triggerBlobDownload(jsonContent, filename, 'application/json;charset=utf-8');
};

export const downloadCsvFile = (csvContent: string, filename: string): void => {
  triggerBlobDownload(csvContent, filename, 'text/csv;charset=utf-8');
};
