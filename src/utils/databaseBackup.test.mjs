import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDatabaseBackupPayload,
  formatBackupFilename,
  serializeBackupToJson,
} from './databaseBackup.ts';

test('buildDatabaseBackupPayload - construye estructura completa con metadatos y conteos exactos', () => {
  const fixedDate = new Date('2026-12-01T13:30:45.000Z');
  const sourceUsers = [{ id: 'u1', rut: '13961491-7', rol: 'Administrador' }];
  const sourceDatos = [
    { rut: '13961491-7', nombres: 'Bruno' },
    { rut: '12772310-9', nombres: 'Cristian' },
  ];
  const sourcePostitulos = [{ id: 'p1', rut: '13961491-7', pos_titulo: 'Magíster' }];
  const sourceExperiencias = [
    { id: 'e1', rut: '13961491-7', exp_empresa: 'Empresa A' },
    { id: 'e2', rut: '12772310-9', exp_empresa: 'Empresa B' },
    { id: 'e3', rut: '12772310-9', exp_empresa: 'Empresa C' },
  ];
  const sourceClics = [{ id: 'c1', candidato_rut: '12772310-9' }];

  const payload = buildDatabaseBackupPayload(
    {
      perfiles_usuarios: sourceUsers,
      datos_personales: sourceDatos,
      postitulos: sourcePostitulos,
      experiencia_laboral: sourceExperiencias,
      candidatos_clics_log: sourceClics,
    },
    {
      source: 'supabase',
      exportedAt: fixedDate,
      exportedBy: {
        rut: '13961491-7',
        username: 'blanger',
        email: 'blanger@gmail.com',
      },
    }
  );

  assert.equal(payload.metadata.version, '1.0.0');
  assert.equal(payload.metadata.application, 'Talento Republicano');
  assert.equal(payload.metadata.source, 'supabase');
  assert.equal(payload.metadata.exported_at, '2026-12-01T13:30:45.000Z');
  assert.deepEqual(payload.metadata.exported_by, {
    rut: '13961491-7',
    username: 'blanger',
    email: 'blanger@gmail.com',
  });
  assert.deepEqual(payload.metadata.counts, {
    perfiles_usuarios: 1,
    datos_personales: 2,
    postitulos: 1,
    experiencia_laboral: 3,
    candidatos_clics_log: 1,
    total_records: 8,
  });
  assert.deepEqual(payload.metadata.warnings, []);

  // Verifica inmutabilidad: mutar la entrada no altera el respaldo generado
  sourceUsers[0].rol = 'Usuario';
  sourceDatos.push({ rut: '99999999-9', nombres: 'Mutado' });
  assert.equal(payload.tables.perfiles_usuarios[0].rol, 'Administrador');
  assert.equal(payload.tables.datos_personales.length, 2);
});

test('buildDatabaseBackupPayload - maneja entradas nulas, indefinidas o vacías sin excepciones', () => {
  const payloadNull = buildDatabaseBackupPayload(null, null);
  assert.equal(payloadNull.metadata.source, 'local_fallback');
  assert.equal(payloadNull.metadata.counts.total_records, 0);
  assert.deepEqual(payloadNull.tables, {
    perfiles_usuarios: [],
    datos_personales: [],
    postitulos: [],
    experiencia_laboral: [],
    candidatos_clics_log: [],
  });

  const payloadUndefined = buildDatabaseBackupPayload(undefined, {
    warnings: ['  ', 'Advertencia válida'],
  });
  assert.equal(payloadUndefined.metadata.counts.total_records, 0);
  assert.deepEqual(payloadUndefined.metadata.warnings, ['Advertencia válida']);
});

test('formatBackupFilename - genera nombre válido, sin caracteres inválidos y con extensión .json', () => {
  const localDate = new Date(2026, 11, 1, 9, 5, 7); // 2026-12-01 09:05:07 hora local
  const filename = formatBackupFilename(localDate);
  assert.equal(filename, 'respaldo_bd_talento_republicano_2026-12-01_09-05-07.json');
  assert.equal(filename.includes(':'), false);
  assert.equal(filename.endsWith('.json'), true);
});

test('serializeBackupToJson - produce un JSON válido y parseable', () => {
  const payload = buildDatabaseBackupPayload(
    { perfiles_usuarios: [{ id: '1', rut: '13961491-7' }] },
    { source: 'supabase' }
  );
  const jsonText = serializeBackupToJson(payload);
  const parsed = JSON.parse(jsonText);

  assert.equal(parsed.metadata.counts.perfiles_usuarios, 1);
  assert.equal(parsed.tables.perfiles_usuarios[0].rut, '13961491-7');
});
