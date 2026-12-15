import { jsPDF } from 'jspdf';
import type { DatosPersonales, Postitulo, ExperienciaLaboral } from '../types/curriculum.types';
import {
  buildMinimalistCvModel,
  MinimalistCvModel,
  MinimalistCvPrintOptions,
} from './minimalistCvPrint';

/**
 * Wrapper desacoplado sobre jsPDF para generar e imprimir un currículum vitae
 * en formato PDF minimalista y completamente limpio:
 * - Sin URL de la página web
 * - Sin fecha ni hora de impresión
 * - Sin título ni pie de página del navegador
 * - Sin imágenes ni menciones institucionales
 */

const PAGE_WIDTH_MM = 215.9; // Letter width
const PAGE_HEIGHT_MM = 279.4; // Letter height
const MARGIN_X_MM = 18;
const MARGIN_TOP_MM = 18;
const MARGIN_BOTTOM_MM = 18;
const CONTENT_WIDTH_MM = PAGE_WIDTH_MM - MARGIN_X_MM * 2;
const MAX_Y_MM = PAGE_HEIGHT_MM - MARGIN_BOTTOM_MM;

const COLOR_INK_DARK: [number, number, number] = [17, 24, 39];
const COLOR_INK_MEDIUM: [number, number, number] = [55, 65, 81];
const COLOR_INK_MUTED: [number, number, number] = [107, 114, 128];
const COLOR_RULE_LIGHT: [number, number, number] = [209, 213, 219];

/**
 * Construye el documento jsPDF a partir del modelo puro del CV.
 */
export const createMinimalistCvPdfDoc = (model: MinimalistCvModel): jsPDF => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter',
    compress: true,
  });

  // Metadatos completamente neutrales
  doc.setProperties({
    title: 'Currículum Vitae',
    subject: '',
    author: '',
    keywords: '',
    creator: '',
  });

  let y = MARGIN_TOP_MM;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > MAX_Y_MM) {
      doc.addPage();
      y = MARGIN_TOP_MM;
    }
  };

  const drawWrappedText = (
    text: string,
    x: number,
    maxWidth: number,
    lineHeightMm: number
  ) => {
    const paragraphs = text.split(/\r?\n/);
    paragraphs.forEach(paragraph => {
      const cleanParagraph = paragraph.trim();
      if (!cleanParagraph) {
        y += lineHeightMm * 0.5;
        return;
      }
      const lines = doc.splitTextToSize(cleanParagraph, maxWidth) as string[];
      lines.forEach(line => {
        ensureSpace(lineHeightMm);
        doc.text(line, x, y);
        y += lineHeightMm;
      });
    });
  };

  const drawSectionHeading = (title: string) => {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...COLOR_INK_DARK);
    doc.text(title.toUpperCase(), MARGIN_X_MM, y);
    y += 1.8;
    doc.setDrawColor(...COLOR_RULE_LIGHT);
    doc.setLineWidth(0.3);
    doc.line(MARGIN_X_MM, y, PAGE_WIDTH_MM - MARGIN_X_MM, y);
    y += 5.5;
  };

  // === ENCABEZADO DEL POSTULANTE ===
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(...COLOR_INK_DARK);
  const nameLines = doc.splitTextToSize(model.displayName, CONTENT_WIDTH_MM) as string[];
  nameLines.forEach(line => {
    doc.text(line, MARGIN_X_MM, y);
    y += 7;
  });

  if (model.contactLine) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLOR_INK_MEDIUM);
    drawWrappedText(model.contactLine, MARGIN_X_MM, CONTENT_WIDTH_MM, 4.5);
  }

  if (model.personalMetaLine) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...COLOR_INK_MUTED);
    drawWrappedText(model.personalMetaLine, MARGIN_X_MM, CONTENT_WIDTH_MM, 4.3);
  }

  y += 1.5;
  doc.setDrawColor(...COLOR_INK_DARK);
  doc.setLineWidth(0.45);
  doc.line(MARGIN_X_MM, y, PAGE_WIDTH_MM - MARGIN_X_MM, y);
  y += 7.5;

  // === SECCIÓN 1: FORMACIÓN ACADÉMICA Y POSTÍTULOS ===
  drawSectionHeading('Formación Académica y Postítulos');

  if (model.postitulos.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLOR_INK_MUTED);
    doc.text('Sin antecedentes académicos registrados.', MARGIN_X_MM, y);
    y += 7;
  } else {
    model.postitulos.forEach(pos => {
      ensureSpace(14);

      const rightColWidth = pos.statusBadge ? 38 : 0;
      const leftColWidth = CONTENT_WIDTH_MM - (rightColWidth > 0 ? rightColWidth + 4 : 0);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(...COLOR_INK_DARK);
      const tituloLines = doc.splitTextToSize(pos.titulo || 'Título', leftColWidth) as string[];

      const headerStartY = y;
      tituloLines.forEach(line => {
        ensureSpace(4.8);
        doc.text(line, MARGIN_X_MM, y);
        y += 4.6;
      });

      if (pos.statusBadge) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...COLOR_INK_MEDIUM);
        doc.text(pos.statusBadge, PAGE_WIDTH_MM - MARGIN_X_MM, headerStartY, { align: 'right' });
      }

      if (pos.institucion) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(...COLOR_INK_MEDIUM);
        drawWrappedText(pos.institucion, MARGIN_X_MM, CONTENT_WIDTH_MM, 4.3);
      }

      if (pos.metaLine) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(...COLOR_INK_MUTED);
        drawWrappedText(pos.metaLine, MARGIN_X_MM, CONTENT_WIDTH_MM, 4.0);
      }

      y += 3.2;
    });
  }

  y += 2;

  // === SECCIÓN 2: EXPERIENCIA LABORAL ===
  drawSectionHeading('Experiencia Laboral');

  if (model.experiencias.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLOR_INK_MUTED);
    doc.text('Sin experiencias laborales registradas.', MARGIN_X_MM, y);
    y += 7;
  } else {
    model.experiencias.forEach(exp => {
      // Reservar espacio mínimo para cabecera del cargo + empresa + metadatos
      ensureSpace(16);

      const rightColWidth = exp.period ? 38 : 0;
      const leftColWidth = CONTENT_WIDTH_MM - (rightColWidth > 0 ? rightColWidth + 4 : 0);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(...COLOR_INK_DARK);
      const cargoLines = doc.splitTextToSize(exp.cargo || 'Cargo', leftColWidth) as string[];

      const headerStartY = y;
      cargoLines.forEach(line => {
        ensureSpace(4.8);
        doc.text(line, MARGIN_X_MM, y);
        y += 4.6;
      });

      if (exp.period) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...COLOR_INK_MEDIUM);
        doc.text(exp.period, PAGE_WIDTH_MM - MARGIN_X_MM, headerStartY, { align: 'right' });
      }

      if (exp.empresa) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(...COLOR_INK_MEDIUM);
        drawWrappedText(exp.empresa, MARGIN_X_MM, CONTENT_WIDTH_MM, 4.3);
      }

      if (exp.metaLine) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(...COLOR_INK_MUTED);
        drawWrappedText(exp.metaLine, MARGIN_X_MM, CONTENT_WIDTH_MM, 4.0);
      }

      if (exp.description) {
        y += 0.6;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(...COLOR_INK_DARK);
        drawWrappedText(exp.description, MARGIN_X_MM, CONTENT_WIDTH_MM, 4.4);
      }

      y += 3.5;
    });
  }

  return doc;
};

/**
 * Abre el diálogo de impresión nativo directamente sobre el PDF Blob generado,
 * eliminando de raíz URLs, fechas/horas y encabezados del navegador.
 * Si el entorno no permite imprimir un PDF en iframe, descarga el PDF automáticamente.
 */
export const generateAndPrintMinimalistCvPdf = (
  datosPersonales?: DatosPersonales | null,
  postitulos?: readonly Postitulo[] | null,
  experiencias?: readonly ExperienciaLaboral[] | null,
  fallbackRut?: string | null,
  options?: MinimalistCvPrintOptions | null
): void => {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    throw new Error('La impresión PDF solo está disponible en el navegador.');
  }

  const model = buildMinimalistCvModel(
    datosPersonales,
    postitulos,
    experiencias,
    fallbackRut,
    options
  );
  const doc = createMinimalistCvPdfDoc(model);
  const pdfBlob = doc.output('blob');
  const blobUrl = URL.createObjectURL(pdfBlob);

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '1px';
  iframe.style.height = '1px';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  iframe.src = blobUrl;

  let cleanedUp = false;
  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
    URL.revokeObjectURL(blobUrl);
  };

  iframe.onload = () => {
    setTimeout(() => {
      try {
        const frameWin = iframe.contentWindow;
        if (!frameWin) {
          throw new Error('Iframe PDF no disponible');
        }
        frameWin.addEventListener('afterprint', cleanup, { once: true });
        frameWin.focus();
        frameWin.print();
      } catch {
        // Respaldo seguro en navegadores sin visor PDF imprimible en iframe
        cleanup();
        doc.save(model.filename);
      } finally {
        setTimeout(cleanup, 90000);
      }
    }, 250);
  };

  document.body.appendChild(iframe);
};
