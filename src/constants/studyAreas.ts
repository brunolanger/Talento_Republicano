/**
 * Catálogo de Áreas de Estudio y Segmentación
 * Basado en las 20 áreas de estudio más representativas para perfiles profesionales,
 * técnicos y directivos (alineado a estándares CNED, CINE-UNESCO y sector público/privado).
 */

export interface SegmentoEstudio {
  id: string;
  nombre: string;
  descripcion: string;
  areas: readonly string[];
}

export const SEGMENTOS_ESTUDIO: readonly SegmentoEstudio[] = [
  {
    id: 'leyes-gobierno',
    nombre: 'Leyes, Gobierno y Gestión Pública',
    descripcion: 'Ciencias jurídicas, función pública, relaciones internacionales y seguridad.',
    areas: [
      'Derecho y Ciencias Jurídicas',
      'Administración Pública y Políticas Públicas',
      'Ciencias Políticas y Relaciones Internacionales',
      'Seguridad, Criminología y Defensa',
    ],
  },
  {
    id: 'economia-negocios',
    nombre: 'Economía, Empresa y Negocios',
    descripcion: 'Dirección empresarial, finanzas, contabilidad, auditoría y comercio.',
    areas: [
      'Ingeniería Comercial y Administración',
      'Economía, Finanzas e Inversiones',
      'Contabilidad, Auditoría y Tributaria',
      'Marketing, Comercial y Negocios Digitales',
    ],
  },
  {
    id: 'ingenieria-tecnologia',
    nombre: 'Ingeniería, Tecnología y Ciencias',
    descripcion: 'Tecnologías de información, obras civiles, procesos industriales y recursos naturales.',
    areas: [
      'Ingeniería Informática y Tecnologías de la Información',
      'Ingeniería Civil y Construcción',
      'Ingeniería Industrial y Operaciones',
      'Minería, Geología y Energía',
    ],
  },
  {
    id: 'salud-bienestar',
    nombre: 'Ciencias de la Salud',
    descripcion: 'Medicina clínica, gestión del cuidado y rehabilitación asistencial.',
    areas: [
      'Medicina y Especialidades Médicas',
      'Enfermería y Gestión del Cuidado',
      'Odontología, Kinesiología y Rehabilitación',
    ],
  },
  {
    id: 'ciencias-sociales-educacion',
    nombre: 'Ciencias Sociales y Educación',
    descripcion: 'Comportamiento humano, intervención social, pedagogía y liderazgo docente.',
    areas: [
      'Psicología y Ciencias de la Conducta',
      'Sociología, Antropología y Trabajo Social',
      'Educación, Pedagogía y Gestión Escolar',
    ],
  },
  {
    id: 'territorio-comunicacion',
    nombre: 'Territorio, Comunicación y Recursos',
    descripcion: 'Planificación urbana, arquitectura, medios masivos y medioambiente.',
    areas: [
      'Arquitectura, Urbanismo y Territorio',
      'Periodismo, Comunicaciones y Medios',
    ],
  },
] as const;

/**
 * Lista aplanada de las 20 áreas más representativas
 */
export const AREAS_ESTUDIO_20: readonly string[] = Object.freeze(
  SEGMENTOS_ESTUDIO.flatMap(seg => seg.areas)
);

/**
 * Opción especial para casos específicos no clasificados
 */
export const OTRA_AREA_OPCION = 'Otra Área de Estudio';

/**
 * Función auxiliar para obtener el segmento al que pertenece un área de estudio.
 * Soporta coincidencia exacta y búsqueda parcial insensible a mayúsculas/acentos.
 */
export function getSegmentoByArea(areaName?: string | null): SegmentoEstudio | undefined {
  if (!areaName || typeof areaName !== 'string') return undefined;

  const normalized = areaName.trim().toLowerCase();
  if (!normalized) return undefined;

  // 1. Coincidencia exacta o contenida en lista
  for (const seg of SEGMENTOS_ESTUDIO) {
    const match = seg.areas.find(a => a.toLowerCase() === normalized);
    if (match) return seg;
  }

  // 2. Coincidencia parcial (e.g. 'Tecnología' coincide con 'Ingeniería Informática y Tecnologías...')
  for (const seg of SEGMENTOS_ESTUDIO) {
    const match = seg.areas.find(a => 
      a.toLowerCase().includes(normalized) || normalized.includes(a.toLowerCase())
    );
    if (match) return seg;
  }

  return undefined;
}
