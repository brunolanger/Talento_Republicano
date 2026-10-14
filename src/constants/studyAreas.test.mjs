import test from 'node:test';
import assert from 'node:assert/strict';
import { 
  SEGMENTOS_ESTUDIO, 
  AREAS_ESTUDIO_20, 
  OTRA_AREA_OPCION, 
  getSegmentoByArea 
} from './studyAreas.ts';

test('studyAreas - valida que existan exactamente 20 áreas de estudio representativas', () => {
  assert.equal(AREAS_ESTUDIO_20.length, 20);

  // Verificar que no existan duplicados
  const uniqueAreas = new Set(AREAS_ESTUDIO_20);
  assert.equal(uniqueAreas.size, 20, 'No deben existir áreas de estudio duplicadas');

  // Verificar que cada área sea válida y no exceda el límite de la BD (100 caracteres)
  AREAS_ESTUDIO_20.forEach((area, index) => {
    assert.ok(typeof area === 'string' && area.trim().length > 0, `Área #${index + 1} no es válida`);
    assert.ok(area.length <= 100, `Área "${area}" excede los 100 caracteres permitidos`);
  });
});

test('studyAreas - valida la correcta segmentación de las áreas', () => {
  assert.ok(SEGMENTOS_ESTUDIO.length >= 5, 'Debe haber al menos 5 macro-segmentos');
  
  let totalInSegments = 0;
  for (const seg of SEGMENTOS_ESTUDIO) {
    assert.ok(seg.id && seg.id.length > 0, 'El segmento debe tener ID');
    assert.ok(seg.nombre && seg.nombre.length > 0, 'El segmento debe tener un nombre claro');
    assert.ok(seg.areas.length > 0, `El segmento ${seg.nombre} debe contener al menos un área`);
    totalInSegments += seg.areas.length;
  }

  assert.equal(totalInSegments, 20, 'La suma de áreas en todos los segmentos debe ser exactamente 20');
});

test('studyAreas - valida que todas las 20 áreas pertenezcan a su respectivo segmento', () => {
  const allSegmentAreas = SEGMENTOS_ESTUDIO.flatMap(s => s.areas);
  assert.equal(allSegmentAreas.length, 20);

  // Cada una de las 20 áreas debe resolverse a un segmento válido
  for (const area of AREAS_ESTUDIO_20) {
    const seg = getSegmentoByArea(area);
    assert.ok(seg, `El área "${area}" debe tener un segmento asociado`);
    assert.ok(seg.areas.includes(area), `El segmento "${seg.nombre}" debe incluir el área "${area}"`);
  }
});

test('studyAreas - getSegmentoByArea busca correctamente por coincidencia exacta y parcial', () => {
  // Coincidencia exacta
  const segDerecho = getSegmentoByArea('Derecho y Ciencias Jurídicas');
  assert.ok(segDerecho);
  assert.equal(segDerecho.id, 'leyes-gobierno');

  // Coincidencia insensible a mayúsculas
  const segSalud = getSegmentoByArea('medicina y especialidades médicas');
  assert.ok(segSalud);
  assert.equal(segSalud.id, 'salud-bienestar');

  // Coincidencia parcial histórica (ej: 'Tecnología' o 'Derecho')
  const segTecno = getSegmentoByArea('Tecnología');
  assert.ok(segTecno);
  assert.equal(segTecno.id, 'ingenieria-tecnologia');
});

test('studyAreas - getSegmentoByArea maneja valores nulos, vacíos o indefinidos de forma segura', () => {
  assert.equal(getSegmentoByArea(null), undefined);
  assert.equal(getSegmentoByArea(undefined), undefined);
  assert.equal(getSegmentoByArea(''), undefined);
  assert.equal(getSegmentoByArea('   '), undefined);
  assert.equal(getSegmentoByArea('AreaTotalmenteInexistenteXYZ'), undefined);
});
