import test from 'node:test';
import assert from 'node:assert/strict';
import { isPopMailAdmin } from './userSecurity.ts';
import {
  buildReplyQuote,
  buildReplySubject,
  extractDisplayName,
  extractEmailAddress,
  filterMailSummaries,
  formatBytes,
  isValidEmailAddress,
  parseEmailRecipients,
  sanitizeEmailHtml,
  stripHtmlToPlainText,
  validateComposeMailInput,
} from './popMailUtils.ts';

test('isPopMailAdmin - permite exclusivamente al administrador 13961491-7', () => {
  assert.equal(isPopMailAdmin({ rol: 'Administrador', rut: '13961491-7' }), true);
  assert.equal(isPopMailAdmin({ rol: 'administrador', datosPersonales: { rut: '13.961.491-7' } }), true);
  assert.equal(isPopMailAdmin({ rol: 'Administrador', rut: '15486597-7' }), false);
  assert.equal(isPopMailAdmin({ rol: 'Reclutador', rut: '13961491-7' }), false);
  assert.equal(isPopMailAdmin({ rol: 'Usuario', rut: '13961491-7' }), false);
  assert.equal(isPopMailAdmin(null), false);
  assert.equal(isPopMailAdmin(undefined), false);
  assert.equal(isPopMailAdmin({}), false);
});

test('parseEmailRecipients y extractEmailAddress - deduplica, separa comas/punto y coma y rechaza CRLF', () => {
  assert.equal(isValidEmailAddress('talentos@republicanosaraucania.cl'), true);
  assert.equal(isValidEmailAddress('bad\r\n@evil.com'), false);
  assert.equal(isValidEmailAddress(null), false);

  assert.equal(
    extractEmailAddress('"Equipo Talento" <talentos@republicanosaraucania.cl>'),
    'talentos@republicanosaraucania.cl'
  );
  assert.equal(
    extractDisplayName('"Equipo Talento" <talentos@republicanosaraucania.cl>'),
    'Equipo Talento'
  );

  const parsed = parseEmailRecipients(
    'uno@dominio.cl, UNO@dominio.cl; "Dos" <dos@dominio.cl>, invalido'
  );
  assert.deepEqual(parsed.valid, ['uno@dominio.cl', 'dos@dominio.cl']);
  assert.deepEqual(parsed.invalid, ['invalido']);
});

test('validateComposeMailInput - valida destinatarios, asunto y cuerpo', () => {
  const ok = validateComposeMailInput({
    to: 'destino@dominio.cl',
    cc: 'copia@dominio.cl',
    subject: 'Prueba institucional',
    bodyText: 'Contenido del mensaje',
  });
  assert.equal(ok.isValid, true);
  assert.deepEqual(ok.toList, ['destino@dominio.cl']);
  assert.deepEqual(ok.ccList, ['copia@dominio.cl']);

  const invalid = validateComposeMailInput({
    to: 'correo-invalido',
    subject: '   ',
    bodyText: '',
  });
  assert.equal(invalid.isValid, false);
  assert.ok(invalid.errors.length >= 3);
});

test('sanitizeEmailHtml - elimina scripts, iframes, manejadores on* y enlaces javascript:', () => {
  const hostile =
    '<p onclick="alert(1)">Hola</p><script>steal()</script><iframe src="https://evil.test"></iframe><a href="javascript:alert(2)">clic</a>';
  const clean = sanitizeEmailHtml(hostile);
  assert.equal(/<script/i.test(clean), false);
  assert.equal(/<iframe/i.test(clean), false);
  assert.equal(/onclick=/i.test(clean), false);
  assert.equal(/javascript:/i.test(clean), false);
  assert.equal(clean.includes('Hola'), true);
  assert.equal(sanitizeEmailHtml(null), '');
});

test('buildReplySubject, buildReplyQuote, formatBytes y filterMailSummaries', () => {
  assert.equal(buildReplySubject('Consulta acceso'), 'Re: Consulta acceso');
  assert.equal(buildReplySubject('Re: Consulta acceso'), 'Re: Consulta acceso');
  assert.equal(buildReplySubject(''), 'Re: (Sin asunto)');

  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(2048), '2.0 KB');
  assert.equal(formatBytes(null), '0 B');

  const quote = buildReplyQuote({
    from: 'persona@dominio.cl',
    dateIso: null,
    dateRaw: 'Tue, 15 Dec 2026 10:00:00 -0300',
    textBody: '',
    htmlBody: '<p>Línea uno</p><p>Línea dos</p>',
  });
  assert.equal(quote.includes('> Línea uno'), true);
  assert.equal(quote.includes('> Línea dos'), true);
  assert.equal(stripHtmlToPlainText('<p>Hola &amp; chao</p>'), 'Hola & chao');

  const sample = [
    {
      msgNum: 2,
      uidl: 'u2',
      sizeBytes: 1200,
      from: 'Maria <maria@test.cl>',
      to: 'talentos@republicanosaraucania.cl',
      cc: '',
      subject: 'Solicitud de acceso',
      dateRaw: '',
      dateIso: null,
      messageId: '<2@test.cl>',
      hasAttachments: false,
    },
    {
      msgNum: 1,
      uidl: 'u1',
      sizeBytes: 800,
      from: 'Pedro <pedro@test.cl>',
      to: 'talentos@republicanosaraucania.cl',
      cc: '',
      subject: 'Saludo',
      dateRaw: '',
      dateIso: null,
      messageId: '<1@test.cl>',
      hasAttachments: false,
    },
  ];
  assert.equal(filterMailSummaries(sample, 'solicitud').length, 1);
  assert.equal(filterMailSummaries(sample, '').length, 2);
});
