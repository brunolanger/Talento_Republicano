import type { DatosPersonales, Postitulo, ExperienciaLaboral } from '../types/curriculum.types';

export interface MinimalistCvPrintOptions {
  hideRut?: boolean;
  hideAddress?: boolean;
}

export interface MinimalistCvDocument {
  title: string;
  bodyMarkup: string;
  fullHtml: string;
}

export interface MinimalistCvExperienceItem {
  cargo: string;
  empresa: string;
  period: string;
  metaLine: string;
  description: string;
}

export interface MinimalistCvEducationItem {
  titulo: string;
  institucion: string;
  statusBadge: string;
  metaLine: string;
}

export interface MinimalistCvModel {
  displayName: string;
  filename: string;
  contactLine: string;
  personalMetaLine: string;
  experiencias: MinimalistCvExperienceItem[];
  postitulos: MinimalistCvEducationItem[];
}

/**
 * Normaliza caracteres Unicode fuera de WinAnsi/Latin-1 (comillas tipográficas,
 * guiones largos, viñetas especiales) para garantizar renderizado limpio en PDF.
 */
export const sanitizePdfText = (raw?: string | number | null): string => {
  if (raw === null || raw === undefined) return '';
  return String(raw)
    .replace(/\u2014|\u2013/g, '-')
    .replace(/\u201C|\u201D/g, '"')
    .replace(/\u2018|\u2019/g, "'")
    .replace(/\u2022/g, '-')
    .replace(/\u00A0/g, ' ')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();
};

/**
 * Genera un nombre de archivo PDF neutral y seguro para el sistema operativo.
 */
export const formatMinimalistCvFilename = (displayName?: string | null): string => {
  const clean = (displayName || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);

  return clean && clean.toLowerCase() !== 'curriculum_vitae'
    ? `CV_${clean}.pdf`
    : 'Curriculum_Vitae.pdf';
};

/**
 * Escapa caracteres HTML especiales para prevenir inyección al renderizar
 * el documento minimalista de impresión.
 */
export const escapeHtml = (raw?: string | number | null): string => {
  if (raw === null || raw === undefined) return '';
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

/**
 * Parsea un periodo MM/AAAA o "Presente" a un valor numérico comparable (YYYYMM)
 * para ordenar la trayectoria laboral cronológicamente de más reciente a más antigua.
 */
const parsePeriodScore = (period?: string | null): number => {
  if (!period) return 0;
  const clean = period.trim().toLowerCase();
  if (clean === 'presente' || clean === 'actual' || clean === 'actualidad') {
    return 999999;
  }
  const match = clean.match(/^(\d{1,2})[\/\-](\d{4})$/);
  if (match) {
    const month = parseInt(match[1], 10);
    const year = parseInt(match[2], 10);
    return year * 100 + month;
  }
  const yearOnly = clean.match(/(\d{4})/);
  if (yearOnly) {
    return parseInt(yearOnly[1], 10) * 100;
  }
  return 0;
};

/**
 * Formatea una fecha ISO (YYYY-MM-DD) a DD/MM/AAAA de forma segura.
 */
const formatBirthDate = (rawDate?: string | null): string => {
  if (!rawDate) return '';
  const trimmed = rawDate.trim();
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }
  return trimmed;
};

/**
 * Ordena experiencias sin mutar el arreglo original (más recientes primero).
 */
const sortExperiencesImmutable = (
  experiencias?: readonly ExperienciaLaboral[] | null
): ExperienciaLaboral[] => {
  if (!Array.isArray(experiencias) || experiencias.length === 0) return [];
  return [...experiencias].sort((a, b) => {
    const endDiff = parsePeriodScore(b.exp_fin) - parsePeriodScore(a.exp_fin);
    if (endDiff !== 0) return endDiff;
    return parsePeriodScore(b.exp_inicio) - parsePeriodScore(a.exp_inicio);
  });
};

/**
 * Ordena títulos y postítulos sin mutar el arreglo original (más recientes primero).
 */
const sortPostitulosImmutable = (
  postitulos?: readonly Postitulo[] | null
): Postitulo[] => {
  if (!Array.isArray(postitulos) || postitulos.length === 0) return [];
  return [...postitulos].sort((a, b) => {
    const yearA = typeof a.pos_anio === 'number' ? a.pos_anio : 0;
    const yearB = typeof b.pos_anio === 'number' ? b.pos_anio : 0;
    return yearB - yearA;
  });
};

const joinNonEmpty = (parts: Array<string | null | undefined>, separator: string): string => {
  return parts
    .map(p => (p || '').trim())
    .filter(p => p.length > 0)
    .join(separator);
};

const MINIMALIST_CV_SCOPED_CSS = `
  .cv-minimal-root,
  .cv-minimal-root * {
    box-sizing: border-box;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  }

  .cv-minimal-root {
    background: #ffffff;
    color: #111827;
    font-size: 10.5pt;
    line-height: 1.45;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .cv-minimal-root .print-frame {
    width: 100%;
    border-collapse: collapse;
    border: 0;
  }

  .cv-minimal-root .page-spacer {
    height: 15mm;
    padding: 0;
    border: 0;
  }

  .cv-minimal-root .sheet {
    padding: 0 18mm;
    border: 0;
    vertical-align: top;
  }

  .cv-minimal-root .cv-header {
    border-bottom: 1.5px solid #111827;
    padding-bottom: 10px;
    margin-bottom: 16px;
  }

  .cv-minimal-root .cv-name {
    margin: 0;
    font-size: 20pt;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: #111827;
  }

  .cv-minimal-root .cv-contact {
    margin-top: 6px;
    font-size: 9.5pt;
    color: #374151;
  }

  .cv-minimal-root .cv-personal-meta {
    margin-top: 3px;
    font-size: 9pt;
    color: #4b5563;
  }

  .cv-minimal-root .cv-section {
    margin-bottom: 16px;
  }

  .cv-minimal-root .cv-section-title {
    margin: 0 0 10px 0;
    padding-bottom: 4px;
    border-bottom: 1px solid #d1d5db;
    font-size: 10.5pt;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #111827;
    break-after: avoid;
    page-break-after: avoid;
  }

  .cv-minimal-root .entry {
    margin-bottom: 11px;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .cv-minimal-root .entry:last-child {
    margin-bottom: 0;
  }

  .cv-minimal-root .entry-header {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 12px;
  }

  .cv-minimal-root .entry-title {
    margin: 0;
    font-size: 10.5pt;
    font-weight: 700;
    color: #111827;
  }

  .cv-minimal-root .entry-subtitle {
    font-size: 9.5pt;
    font-weight: 600;
    color: #374151;
  }

  .cv-minimal-root .entry-period {
    font-size: 9pt;
    font-weight: 600;
    color: #4b5563;
    white-space: nowrap;
    flex-shrink: 0;
  }

  .cv-minimal-root .entry-meta {
    margin-top: 2px;
    font-size: 8.75pt;
    color: #6b7280;
  }

  .cv-minimal-root .entry-description {
    margin: 4px 0 0 0;
    font-size: 9.5pt;
    color: #1f2937;
    white-space: pre-line;
  }

  .cv-minimal-root .empty-note {
    margin: 0;
    font-size: 9.5pt;
    color: #6b7280;
    font-style: italic;
  }
`;

/**
 * Construye el título neutral, el fragmento HTML con estilos encapsulados
 * (para impresión top-level sin encabezados/URL del navegador) y el documento HTML completo.
 */
export const buildMinimalistCvDocument = (
  datosPersonales?: DatosPersonales | null,
  postitulos?: readonly Postitulo[] | null,
  experiencias?: readonly ExperienciaLaboral[] | null,
  fallbackRut?: string | null,
  options?: MinimalistCvPrintOptions | null
): MinimalistCvDocument => {
  const dp = datosPersonales || null;
  const hideRut = Boolean(options?.hideRut);
  const hideAddress = Boolean(options?.hideAddress);

  const fullName = dp
    ? joinNonEmpty([dp.nombres, dp.apellido_paterno, dp.apellido_materno], ' ')
    : '';
  const displayName = fullName || 'Currículum Vitae';
  const rut = hideRut ? '' : (dp?.rut || fallbackRut || '').trim();

  const location = dp
    ? joinNonEmpty([dp.comuna, dp.ciudad && dp.ciudad !== dp.comuna ? dp.ciudad : '', dp.region, dp.pais], ', ')
    : '';

  const contactItems = [
    rut ? `RUT: ${rut}` : '',
    dp?.email ? dp.email.trim() : '',
    dp?.numero_cel ? dp.numero_cel.trim() : '',
    dp?.fono_fijo ? dp.fono_fijo.trim() : '',
  ].filter(Boolean);

  const personalMetaItems = [
    location,
    !hideAddress && dp?.direccion ? dp.direccion.trim() : '',
    dp?.nacionalidad ? `Nacionalidad: ${dp.nacionalidad.trim()}` : '',
    dp?.fec_nacimiento ? `Fecha de nacimiento: ${formatBirthDate(dp.fec_nacimiento)}` : '',
  ].filter(Boolean);

  const sortedExperiencias = sortExperiencesImmutable(experiencias);
  const sortedPostitulos = sortPostitulosImmutable(postitulos);

  const experienciasHtml =
    sortedExperiencias.length === 0
      ? '<p class="empty-note">Sin experiencias laborales registradas.</p>'
      : sortedExperiencias
          .map(exp => {
            const period = joinNonEmpty([exp.exp_inicio, exp.exp_fin], ' — ');
            const metaLine = joinNonEmpty(
              [
                exp.exp_area_trabajo,
                exp.exp_rubro,
                exp.exp_rel_laboral,
                joinNonEmpty([exp.exp_region, exp.exp_pais], ', '),
                exp.exp_personas_cargo && exp.exp_personas_cargo > 0
                  ? `${exp.exp_personas_cargo} personas a cargo`
                  : '',
              ],
              ' · '
            );

            return `
              <article class="entry">
                <div class="entry-header">
                  <div>
                    <h3 class="entry-title">${escapeHtml(exp.exp_cargo)}</h3>
                    <div class="entry-subtitle">${escapeHtml(exp.exp_empresa)}</div>
                  </div>
                  ${period ? `<div class="entry-period">${escapeHtml(period)}</div>` : ''}
                </div>
                ${metaLine ? `<div class="entry-meta">${escapeHtml(metaLine)}</div>` : ''}
                ${
                  exp.exp_descripcion && exp.exp_descripcion.trim()
                    ? `<p class="entry-description">${escapeHtml(exp.exp_descripcion.trim())}</p>`
                    : ''
                }
              </article>
            `;
          })
          .join('');

  const postitulosHtml =
    sortedPostitulos.length === 0
      ? '<p class="empty-note">Sin antecedentes académicos registrados.</p>'
      : sortedPostitulos
          .map(pos => {
            const rightBadge = joinNonEmpty(
              [pos.pos_estado, pos.pos_anio ? String(pos.pos_anio) : ''],
              ' · '
            );
            const metaLine = joinNonEmpty(
              [
                pos.pos_tipo_postitulo,
                pos.pos_area_estudio,
                pos.pos_tipo_institucion,
                pos.pos_pais,
                pos.pos_horas && pos.pos_horas > 0 ? `${pos.pos_horas} horas` : '',
              ],
              ' · '
            );

            return `
              <article class="entry">
                <div class="entry-header">
                  <div>
                    <h3 class="entry-title">${escapeHtml(pos.pos_titulo)}</h3>
                    <div class="entry-subtitle">${escapeHtml(pos.pos_institucion)}</div>
                  </div>
                  ${rightBadge ? `<div class="entry-period">${escapeHtml(rightBadge)}</div>` : ''}
                </div>
                ${metaLine ? `<div class="entry-meta">${escapeHtml(metaLine)}</div>` : ''}
              </article>
            `;
          })
          .join('');

  const title = fullName ? `Currículum Vitae - ${fullName}` : 'Currículum Vitae';

  const bodyMarkup = `
    <style>${MINIMALIST_CV_SCOPED_CSS}</style>
    <div class="cv-minimal-root">
      <table class="print-frame" role="presentation">
        <thead>
          <tr><td class="page-spacer"></td></tr>
        </thead>
        <tbody>
          <tr>
            <td class="sheet">
              <header class="cv-header">
                <h1 class="cv-name">${escapeHtml(displayName)}</h1>
                ${
                  contactItems.length > 0
                    ? `<div class="cv-contact">${escapeHtml(contactItems.join('  ·  '))}</div>`
                    : ''
                }
                ${
                  personalMetaItems.length > 0
                    ? `<div class="cv-personal-meta">${escapeHtml(personalMetaItems.join('  ·  '))}</div>`
                    : ''
                }
              </header>

              <section class="cv-section">
                <h2 class="cv-section-title">Formación Académica y Postítulos</h2>
                ${postitulosHtml}
              </section>

              <section class="cv-section">
                <h2 class="cv-section-title">Experiencia Laboral</h2>
                ${experienciasHtml}
              </section>
            </td>
          </tr>
        </tbody>
        <tfoot>
          <tr><td class="page-spacer"></td></tr>
        </tfoot>
      </table>
    </div>
  `;

  const fullHtml = `<!DOCTYPE html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <title>${escapeHtml(title)}</title>
    <style>
      @page { size: letter; margin: 0mm; }
      html, body { margin: 0; padding: 0; background: #ffffff; }
    </style>
  </head>
  <body>${bodyMarkup}</body>
</html>`;

  return { title, bodyMarkup, fullHtml };
};

/**
 * Construye el modelo estructurado e inmutable del currículum minimalista,
 * listo para ser consumido por el generador PDF sin dependencias de UI.
 */
export const buildMinimalistCvModel = (
  datosPersonales?: DatosPersonales | null,
  postitulos?: readonly Postitulo[] | null,
  experiencias?: readonly ExperienciaLaboral[] | null,
  fallbackRut?: string | null,
  options?: MinimalistCvPrintOptions | null
): MinimalistCvModel => {
  const dp = datosPersonales || null;
  const hideRut = Boolean(options?.hideRut);
  const hideAddress = Boolean(options?.hideAddress);

  const fullName = dp
    ? joinNonEmpty([dp.nombres, dp.apellido_paterno, dp.apellido_materno], ' ')
    : '';
  const displayName = sanitizePdfText(fullName || 'Currículum Vitae');
  const rut = hideRut ? '' : sanitizePdfText(dp?.rut || fallbackRut || '');

  const location = dp
    ? joinNonEmpty(
        [dp.comuna, dp.ciudad && dp.ciudad !== dp.comuna ? dp.ciudad : '', dp.region, dp.pais],
        ', '
      )
    : '';

  const contactItems = [
    rut ? `RUT: ${rut}` : '',
    dp?.email ? sanitizePdfText(dp.email) : '',
    dp?.numero_cel ? sanitizePdfText(dp.numero_cel) : '',
    dp?.fono_fijo ? sanitizePdfText(dp.fono_fijo) : '',
  ].filter(Boolean);

  const personalMetaItems = [
    sanitizePdfText(location),
    !hideAddress && dp?.direccion ? sanitizePdfText(dp.direccion) : '',
    dp?.nacionalidad ? `Nacionalidad: ${sanitizePdfText(dp.nacionalidad)}` : '',
    dp?.fec_nacimiento ? `Fecha de nacimiento: ${formatBirthDate(dp.fec_nacimiento)}` : '',
  ].filter(Boolean);

  const sortedExperiencias = sortExperiencesImmutable(experiencias).map(exp => ({
    cargo: sanitizePdfText(exp.exp_cargo),
    empresa: sanitizePdfText(exp.exp_empresa),
    period: sanitizePdfText(joinNonEmpty([exp.exp_inicio, exp.exp_fin], ' - ')),
    metaLine: sanitizePdfText(
      joinNonEmpty(
        [
          exp.exp_area_trabajo,
          exp.exp_rubro,
          exp.exp_rel_laboral,
          joinNonEmpty([exp.exp_region, exp.exp_pais], ', '),
          exp.exp_personas_cargo && exp.exp_personas_cargo > 0
            ? `${exp.exp_personas_cargo} personas a cargo`
            : '',
        ],
        ' · '
      )
    ),
    description: sanitizePdfText(exp.exp_descripcion),
  }));

  const sortedPostitulos = sortPostitulosImmutable(postitulos).map(pos => ({
    titulo: sanitizePdfText(pos.pos_titulo),
    institucion: sanitizePdfText(pos.pos_institucion),
    statusBadge: sanitizePdfText(
      joinNonEmpty([pos.pos_estado, pos.pos_anio ? String(pos.pos_anio) : ''], ' · ')
    ),
    metaLine: sanitizePdfText(
      joinNonEmpty(
        [
          pos.pos_tipo_postitulo,
          pos.pos_area_estudio,
          pos.pos_tipo_institucion,
          pos.pos_pais,
          pos.pos_horas && pos.pos_horas > 0 ? `${pos.pos_horas} horas` : '',
        ],
        ' · '
      )
    ),
  }));

  return {
    displayName,
    filename: formatMinimalistCvFilename(fullName),
    contactLine: contactItems.join('  ·  '),
    personalMetaLine: personalMetaItems.join('  ·  '),
    experiencias: sortedExperiencias,
    postitulos: sortedPostitulos,
  };
};

/**
 * Helper de conveniencia que retorna el documento HTML5 completo.
 */
export const buildMinimalistCvHtml = (
  datosPersonales?: DatosPersonales | null,
  postitulos?: readonly Postitulo[] | null,
  experiencias?: readonly ExperienciaLaboral[] | null,
  fallbackRut?: string | null,
  options?: MinimalistCvPrintOptions | null
): string => {
  return buildMinimalistCvDocument(datosPersonales, postitulos, experiencias, fallbackRut, options).fullHtml;
};
