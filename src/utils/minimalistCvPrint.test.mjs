import test from 'node:test';
import assert from 'node:assert/strict';
import { isBlockedPrintShortcut } from './printGuard.ts';
import {
  buildMinimalistCvHtml,
  buildMinimalistCvModel,
  escapeHtml,
  sanitizePdfText,
  formatMinimalistCvFilename,
} from './minimalistCvPrint.ts';

test('isBlockedPrintShortcut - bloquea Ctrl+P y Meta/Windows+P, pero permite otras teclas', () => {
  assert.equal(isBlockedPrintShortcut({ key: 'p', ctrlKey: true, metaKey: false }), true);
  assert.equal(isBlockedPrintShortcut({ key: 'P', ctrlKey: true, metaKey: false }), true);
  assert.equal(isBlockedPrintShortcut({ key: 'p', ctrlKey: false, metaKey: true }), true);
  assert.equal(isBlockedPrintShortcut({ key: 'P', ctrlKey: false, metaKey: true }), true);

  // Teclas permitidas
  assert.equal(isBlockedPrintShortcut({ key: 'p', ctrlKey: false, metaKey: false }), false);
  assert.equal(isBlockedPrintShortcut({ key: 'c', ctrlKey: true, metaKey: false }), false);
  assert.equal(isBlockedPrintShortcut({ key: 'v', ctrlKey: false, metaKey: true }), false);

  // Casos borde
  assert.equal(isBlockedPrintShortcut(null), false);
  assert.equal(isBlockedPrintShortcut(undefined), false);
  assert.equal(isBlockedPrintShortcut({}), false);
});

test('buildMinimalistCvHtml - genera formato minimalista sin imágenes ni alusión a Republicanos', () => {
  const datos = {
    rut: '12772310-9',
    nombres: 'Cristian Alexis',
    apellido_paterno: 'Chávez',
    apellido_materno: 'Illanes',
    fec_nacimiento: '1975-01-02',
    nacionalidad: 'Chilena',
    pais: 'Chile',
    region: 'La Araucanía',
    comuna: 'Temuco',
    ciudad: 'Temuco',
    direccion: 'Av. Alemania 1234',
    email: 'cristian@correo.cl',
    numero_cel: '+56 9 7362 1336',
  };

  const postitulos = [
    {
      rut: '12772310-9',
      pos_pais: 'Chile',
      pos_tipo_institucion: 'Universidad',
      pos_institucion: 'Universidad de La Frontera',
      pos_titulo: 'Ingeniería Comercial',
      pos_area_estudio: 'Administración',
      pos_tipo_postitulo: 'Título Profesional',
      pos_estado: 'Titulado',
      pos_anio: 2005,
    },
    {
      rut: '12772310-9',
      pos_pais: 'Chile',
      pos_tipo_institucion: 'Universidad',
      pos_institucion: 'Universidad Mayor',
      pos_titulo: 'Magíster en Gestión Pública',
      pos_area_estudio: 'Gestión Pública',
      pos_tipo_postitulo: 'Magister',
      pos_estado: 'Titulado',
      pos_anio: 2018,
    },
  ];

  const experiencias = [
    {
      rut: '12772310-9',
      exp_empresa: 'Empresa Antigua Ltda.',
      exp_cargo: 'Analista Financiero',
      exp_area_trabajo: 'Finanzas',
      exp_rel_laboral: 'Código del Trabajo',
      exp_inicio: '01/2010',
      exp_fin: '12/2015',
      exp_rubro: 'Servicios',
      exp_pais: 'Chile',
      exp_region: 'La Araucanía',
      exp_descripcion: 'Control presupuestario y reportes mensuales.',
    },
    {
      rut: '12772310-9',
      exp_empresa: 'Consultora Actual S.A.',
      exp_cargo: 'Director de Proyectos',
      exp_area_trabajo: 'Gestión',
      exp_rel_laboral: 'Código del Trabajo',
      exp_inicio: '03/2020',
      exp_fin: 'Presente',
      exp_rubro: 'Consultoría',
      exp_pais: 'Chile',
      exp_region: 'La Araucanía',
      exp_personas_cargo: 8,
      exp_descripcion: 'Liderazgo de equipos multidisciplinarios.',
    },
  ];

  const html = buildMinimalistCvHtml(datos, postitulos, experiencias);

  // Contiene datos clave del postulante
  assert.ok(html.includes('Cristian Alexis Chávez Illanes'));
  assert.ok(html.includes('RUT: 12772310-9'));
  assert.ok(html.includes('cristian@correo.cl'));
  assert.ok(html.includes('Director de Proyectos'));
  assert.ok(html.includes('Magíster en Gestión Pública'));
  assert.ok(html.includes('8 personas a cargo'));

  // Orden de secciones: Formación Académica y Postítulos ANTES que Experiencia Laboral
  assert.ok(
    html.indexOf('Formación Académica y Postítulos') < html.indexOf('Experiencia Laboral')
  );

  // Orden cronológico descendente (Presente antes que 2015; 2018 antes que 2005)
  assert.ok(html.indexOf('Director de Proyectos') < html.indexOf('Analista Financiero'));
  assert.ok(html.indexOf('Magíster en Gestión Pública') < html.indexOf('Ingeniería Comercial'));

  // Regla estricta: cero imágenes, cero SVG, cero referencias a Republicanos o Partido
  assert.equal(/republican/i.test(html), false);
  assert.equal(/partido/i.test(html), false);
  assert.equal(/<img\b/i.test(html), false);
  assert.equal(/<svg\b/i.test(html), false);
  assert.equal(/isotipo|logo/i.test(html), false);
  assert.equal(/background-image/i.test(html), false);
});

test('buildMinimalistCvHtml - escapa HTML y maneja datos nulos o vacíos sin errores', () => {
  assert.equal(escapeHtml('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');

  const htmlEmpty = buildMinimalistCvHtml(null, null, null, '11111111-1');
  assert.ok(htmlEmpty.includes('Currículum Vitae'));
  assert.ok(htmlEmpty.includes('RUT: 11111111-1'));
  assert.ok(htmlEmpty.includes('Sin experiencias laborales registradas.'));
  assert.ok(htmlEmpty.includes('Sin antecedentes académicos registrados.'));
  assert.equal(htmlEmpty.includes('undefined'), false);
});

test('buildMinimalistCvHtml - respeta opciones hideRut y hideAddress al imprimir desde Reclutamiento', () => {
  const datos = {
    rut: '12772310-9',
    nombres: 'Cristian',
    apellido_paterno: 'Chávez',
    nacionalidad: 'Chilena',
    pais: 'Chile',
    region: 'La Araucanía',
    comuna: 'Temuco',
    direccion: 'Calle Privada 999',
    email: 'cristian@correo.cl',
    numero_cel: '+56 9 7362 1336',
  };

  const html = buildMinimalistCvHtml(datos, [], [], '12772310-9', {
    hideRut: true,
    hideAddress: true,
  });

  assert.ok(html.includes('Cristian Chávez'));
  assert.ok(html.includes('cristian@correo.cl'));
  assert.ok(html.includes('Temuco, La Araucanía, Chile'));
  assert.equal(html.includes('12772310-9'), false);
  assert.equal(html.includes('RUT:'), false);
  assert.equal(html.includes('Calle Privada 999'), false);
});

test('buildMinimalistCvModel y utilidades PDF - sanitizan texto, omiten URL/marca y respetan privacidad', () => {
  assert.equal(sanitizePdfText('“Gestión” — Área • 2026'), '"Gestión" - Área - 2026');
  assert.equal(formatMinimalistCvFilename('Mauricio Sebastián Ponce Poblete'), 'CV_Mauricio_Sebastian_Ponce_Poblete.pdf');
  assert.equal(formatMinimalistCvFilename(''), 'Curriculum_Vitae.pdf');

  const model = buildMinimalistCvModel(
    {
      rut: '12772310-9',
      nombres: 'Mauricio Sebastián',
      apellido_paterno: 'Ponce',
      apellido_materno: 'Poblete',
      nacionalidad: 'Chilena',
      pais: 'Chile',
      region: 'La Araucanía',
      comuna: 'Perquenco',
      direccion: 'Dirección Privada 123',
      email: 'mauricio@correo.cl',
    },
    [],
    [],
    '12772310-9',
    { hideRut: true, hideAddress: true }
  );

  assert.equal(model.displayName, 'Mauricio Sebastián Ponce Poblete');
  assert.equal(model.filename, 'CV_Mauricio_Sebastian_Ponce_Poblete.pdf');
  assert.equal(model.contactLine.includes('12772310-9'), false);
  assert.equal(model.personalMetaLine.includes('Dirección Privada 123'), false);
  assert.equal(/republican|http/i.test(JSON.stringify(model)), false);
});
