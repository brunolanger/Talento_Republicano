export interface DatosPersonales {
  rut: string; // Formato RUN: '13961491-7'
  user_id?: string;
  nombres: string;
  apellido_paterno: string;
  apellido_materno?: string;
  fec_nacimiento?: string;
  nacionalidad: string;
  genero?: string;
  pais: string;
  region: string;
  comuna: string;
  ciudad?: string;
  direccion?: string;
  email?: string;
  email_2?: string;
  password?: string;
  numero_cel?: string;
  fono_fijo?: string;
  autorizo?: boolean;
  he_leido?: boolean;
  created_at?: string;
  updated_at?: string;
}

export type TipoInstitucion = 'Universidad' | 'Instituto Profesional' | 'CFT' | 'Otra Institución';
export type TipoPostitulo =
  | 'Título Profesional'
  | 'Título Técnico'
  | 'Diploma'
  | 'Magister'
  | 'Doctorado'
  | 'Curso'
  | 'Especialización';
export type EstadoTitulacion = 'Titulado' | 'Egresado' | 'En Curso';

export interface Postitulo {
  id?: string;
  rut: string;
  pos_pais: string;
  pos_tipo_institucion?: TipoInstitucion | string;
  pos_institucion: string;
  pos_titulo: string;
  pos_area_estudio: string;
  pos_tipo_postitulo?: TipoPostitulo | string;
  pos_estado?: EstadoTitulacion | string;
  pos_anio?: number | null;
  pos_horas?: number | null;
  created_at?: string;
}

export type RelacionLaboral = 
  | 'Titular' 
  | 'Contrata' 
  | 'Honorarios' 
  | 'Código del Trabajo' 
  | 'Suplentes' 
  | 'Otros Estatutos';

export interface ExperienciaLaboral {
  id?: string;
  rut: string;
  exp_empresa: string;
  exp_cargo: string;
  exp_tipo_cargo?: string;
  exp_descripcion?: string; // Breve descripción o detalle del cargo (máx. 400 caracteres)
  exp_area_trabajo: string;
  exp_personas_cargo?: number;
  exp_rel_laboral: RelacionLaboral | string;
  exp_inicio: string; // MM/YYYY
  exp_fin: string; // MM/YYYY o 'Presente'
  exp_rubro: string;
  exp_pais: string;
  exp_region?: string;
  created_at?: string;
}

export interface CompleteCandidateProfile {
  user_id: string;
  user_rut?: string;
  username: string;
  user_email: string;
  rol: string;
  current_password?: string;
  acepta?: boolean;
  created_at?: string;
  user_updated_at?: string;
  created_by_id?: string;
  created_by_rut?: string;
  created_by_username?: string;
  created_by_email?: string;
  datosPersonales: DatosPersonales | null;
  postitulos: Postitulo[];
  experiencias: ExperienciaLaboral[];
  totalExperienciaAnos?: number;
}

export interface RecruiterFilters {
  searchTerm?: string;
  areaEstudio?: string;
  titulo?: string;
  areaTrabajo?: string;
  rubro?: string;
  minAnosExperiencia?: number;
}

export interface RubroDistributionItem {
  rubro: string;
  candidateCount: number;
  percentage: number;
  experienceCount: number;
}

export interface RecruiterMetrics {
  totalPostulantes: number;
  postulantesConPostitulo: number;
  postulantesConExperiencia: number;
  promedioAnosExperiencia: number;
  topAreasEstudio: { area: string; count: number }[];
  topRubros: { rubro: string; count: number }[];
}
