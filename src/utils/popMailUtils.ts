import type { PopMailDetail, PopMailSummary } from '../types/popMail.types';

const EMAIL_REGEX = /^[^\s@<>(),;:"[\]]+@[^\s@<>(),;:"[\]]+\.[^\s@<>(),;:"[\]]{2,}$/;

export const MAX_RECIPIENTS_PER_EMAIL = 50;
export const MAX_MAIL_BODY_BYTES = 200_000;

/**
 * Valida sintaxis básica de correo electrónico sin caracteres de control ni espacios.
 */
export const isValidEmailAddress = (rawEmail?: string | null): boolean => {
  if (!rawEmail) return false;
  const trimmed = rawEmail.trim();
  if (!trimmed || /[\r\n]/.test(trimmed) || trimmed.length > 254) {
    return false;
  }
  return EMAIL_REGEX.test(trimmed);
};

/**
 * Extrae una dirección de correo limpia desde un encabezado RFC 5322
 * (ej: `"Juan Pérez" <juan@dominio.cl>` -> `juan@dominio.cl`).
 */
export const extractEmailAddress = (headerValue?: string | null): string => {
  if (!headerValue) return '';
  const trimmed = headerValue.trim();
  const angleMatch = trimmed.match(/<([^<>]+)>/);
  const candidate = (angleMatch ? angleMatch[1] : trimmed).trim();
  return isValidEmailAddress(candidate) ? candidate : '';
};

/**
 * Extrae el nombre legible de un encabezado `From` o recurre al correo.
 */
export const extractDisplayName = (headerValue?: string | null): string => {
  if (!headerValue) return '(Sin remitente)';
  const trimmed = headerValue.trim();
  if (!trimmed) return '(Sin remitente)';

  const angleIndex = trimmed.indexOf('<');
  if (angleIndex > 0) {
    const rawName = trimmed.slice(0, angleIndex).trim().replace(/^["']|["']$/g, '').trim();
    if (rawName) return rawName;
  }

  const email = extractEmailAddress(trimmed);
  return email || trimmed;
};

/**
 * Parsea una cadena de correos separados por coma o punto y coma en válidos e inválidos (inmutable, sin duplicados).
 */
export const parseEmailRecipients = (raw?: string | null): {
  readonly valid: readonly string[];
  readonly invalid: readonly string[];
} => {
  if (!raw || !raw.trim()) {
    return { valid: [], invalid: [] };
  }

  const tokens = raw
    .split(/[,;]+/)
    .map(part => part.trim())
    .filter(Boolean);

  const valid: string[] = [];
  const invalid: string[] = [];
  const seen = new Set<string>();

  for (const token of tokens) {
    const extracted = extractEmailAddress(token);
    if (!extracted) {
      invalid.push(token);
      continue;
    }
    const key = extracted.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      valid.push(extracted);
    }
  }

  return { valid, invalid };
};

export interface ComposeValidationResult {
  readonly isValid: boolean;
  readonly errors: readonly string[];
  readonly toList: readonly string[];
  readonly ccList: readonly string[];
  readonly bccList: readonly string[];
}

/**
 * Valida todos los campos antes de enviar un correo por SMTP.
 */
export const validateComposeMailInput = (input: {
  to: string;
  cc?: string;
  bcc?: string;
  subject: string;
  bodyText: string;
}): ComposeValidationResult => {
  const errors: string[] = [];

  const toParsed = parseEmailRecipients(input.to);
  const ccParsed = parseEmailRecipients(input.cc);
  const bccParsed = parseEmailRecipients(input.bcc);

  if (toParsed.valid.length === 0) {
    errors.push('Debe ingresar al menos un destinatario válido en el campo "Para".');
  }
  if (toParsed.invalid.length > 0) {
    errors.push(`Destinatario(s) inválido(s) en "Para": ${toParsed.invalid.join(', ')}`);
  }
  if (ccParsed.invalid.length > 0) {
    errors.push(`Destinatario(s) inválido(s) en "CC": ${ccParsed.invalid.join(', ')}`);
  }
  if (bccParsed.invalid.length > 0) {
    errors.push(`Destinatario(s) inválido(s) en "CCO": ${bccParsed.invalid.join(', ')}`);
  }

  const uniqueTotal = new Set(
    [...toParsed.valid, ...ccParsed.valid, ...bccParsed.valid].map(e => e.toLowerCase())
  ).size;
  if (uniqueTotal > MAX_RECIPIENTS_PER_EMAIL) {
    errors.push(`Se permite un máximo de ${MAX_RECIPIENTS_PER_EMAIL} destinatarios por envío.`);
  }

  if (!input.subject || !input.subject.trim()) {
    errors.push('Debe ingresar un asunto para el correo.');
  }

  if (!input.bodyText || !input.bodyText.trim()) {
    errors.push('El cuerpo del mensaje no puede estar vacío.');
  } else if (new TextEncoder().encode(input.bodyText).length > MAX_MAIL_BODY_BYTES) {
    errors.push('El cuerpo del mensaje supera el límite máximo permitido (200 KB).');
  }

  return {
    isValid: errors.length === 0,
    errors,
    toList: toParsed.valid,
    ccList: ccParsed.valid,
    bccList: bccParsed.valid,
  };
};

/**
 * Formatea un tamaño en bytes a KB / MB legible.
 */
export const formatBytes = (bytes?: number | null): string => {
  const safe = typeof bytes === 'number' && Number.isFinite(bytes) && bytes > 0 ? bytes : 0;
  if (safe < 1024) return `${safe} B`;
  if (safe < 1024 * 1024) return `${(safe / 1024).toFixed(1)} KB`;
  return `${(safe / (1024 * 1024)).toFixed(2)} MB`;
};

/**
 * Formatea la fecha de un correo en zona horaria local de Chile.
 */
export const formatMailDate = (dateIso?: string | null, dateRaw?: string): string => {
  if (dateIso) {
    const parsed = new Date(dateIso);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleString('es-CL', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    }
  }
  return dateRaw?.trim() || 'Sin fecha';
};

/**
 * Construye el asunto de respuesta evitando prefijos duplicados "Re:".
 */
export const buildReplySubject = (subject?: string | null): string => {
  const clean = (subject || '').trim();
  if (!clean || clean === '(Sin asunto)') return 'Re: (Sin asunto)';
  return /^re:/i.test(clean) ? clean : `Re: ${clean}`;
};

/**
 * Convierte HTML simple a texto plano seguro para citas o vistas de respaldo.
 */
export const stripHtmlToPlainText = (html?: string | null): string => {
  if (!html) return '';
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

/**
 * Construye el texto citado estándar para responder un correo recibido.
 */
export const buildReplyQuote = (
  message: Pick<PopMailDetail, 'from' | 'dateIso' | 'dateRaw' | 'textBody' | 'htmlBody'>
): string => {
  const originalText = (message.textBody || '').trim() || stripHtmlToPlainText(message.htmlBody);
  const quotedLines = originalText
    ? originalText
        .split(/\r?\n/)
        .map(line => `> ${line}`)
        .join('\n')
    : '> (Mensaje sin contenido de texto)';
  const formattedDate = formatMailDate(message.dateIso, message.dateRaw);
  return `\n\n--- Mensaje original ---\nDe: ${message.from}\nFecha: ${formattedDate}\n\n${quotedLines}`;
};

/**
 * Sanitiza HTML entrante de un correo antes de renderizarlo en un iframe con sandbox estricto.
 * Elimina scripts, iframes, objetos embebidos, formularios, manejadores on* y esquemas peligrosos.
 */
export const sanitizeEmailHtml = (rawHtml?: string | null): string => {
  if (!rawHtml || !rawHtml.trim()) {
    return '';
  }

  let safe = rawHtml
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object[\s\S]*?<\/object>/gi, '')
    .replace(/<embed[^>]*>/gi, '')
    .replace(/<applet[\s\S]*?<\/applet>/gi, '')
    .replace(/<form[\s\S]*?<\/form>/gi, '')
    .replace(/<base[^>]*>/gi, '')
    .replace(/<meta[^>]*http-equiv\s*=\s*["']?refresh["']?[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(["'])\s*(?:javascript|vbscript|data:text\/html)[^"']*\2/gi, '$1="#"');

  const styleGuard =
    '<style>body{margin:0;padding:16px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;font-size:14px;line-height:1.55;color:#1e293b;background:#ffffff;word-wrap:break-word;}img{max-width:100%;height:auto;}table{max-width:100%;}a{color:#0076ce;}</style>';

  if (/<head[\s>]/i.test(safe)) {
    safe = safe.replace(/<head([^>]*)>/i, `<head$1>${styleGuard}`);
  } else if (/<html[\s>]/i.test(safe)) {
    safe = safe.replace(/<html([^>]*)>/i, `<html$1><head>${styleGuard}</head>`);
  } else {
    safe = `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8">${styleGuard}</head><body>${safe}</body></html>`;
  }

  return safe;
};

/**
 * Filtra inmutablemente los resúmenes de correos por remitente, destinatario o asunto.
 */
export const filterMailSummaries = (
  messages: readonly PopMailSummary[],
  searchTerm: string
): PopMailSummary[] => {
  const term = (searchTerm || '').trim().toLowerCase();
  if (!term) {
    return [...messages];
  }

  return messages.filter(m => {
    const haystack = `${m.from} ${m.to} ${m.subject} ${m.dateRaw}`.toLowerCase();
    return haystack.includes(term);
  });
};
