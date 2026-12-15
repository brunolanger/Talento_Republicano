import { UserProfile } from '../types/auth.types';
import { DatosPersonales, Postitulo, ExperienciaLaboral } from '../types/curriculum.types';
import { CandidateClickLogEntry, UserLoginLogEntry } from '../types/tracking.types';

// Claves de LocalStorage
const STORAGE_USERS_KEY = 'talento_rep_users_v1';
const STORAGE_DATOS_KEY = 'talento_rep_datos_v1';
const STORAGE_POSTITULOS_KEY = 'talento_rep_postitulos_v1';
const STORAGE_EXPERIENCIAS_KEY = 'talento_rep_experiencias_v1';
const STORAGE_CURRENT_USER_KEY = 'talento_rep_current_user_v1';
const STORAGE_CLICS_KEY = 'talento_rep_candidatos_clics_v1';
const STORAGE_LOGINS_KEY = 'talento_rep_usuarios_ingresos_v1';

export interface StoredUser extends UserProfile {
  passwordHash: string; // Para simulación local
  created_by_id?: string;
  created_by_rut?: string;
  created_by_username?: string;
  created_by_email?: string;
}

const DEFAULT_USERS: StoredUser[] = [
  {
    id: 'a0000000-0000-0000-0000-000000000001',
    rut: '11111111-1',
    username: 'Admin',
    email: 'admin@local.test',
    rol: 'Administrador',
    passwordHash: 'nuevo123',
    created_at: new Date().toISOString(),
  },
  {
    id: 'a0000000-0000-0000-0000-000000000002',
    rut: '22222222-2',
    username: 'Reclutador',
    email: 'reclutador@local.test',
    rol: 'Reclutador',
    passwordHash: 'nuevo123',
    created_at: new Date().toISOString(),
  },
  {
    id: 'b0000000-0000-0000-0000-000000000001',
    rut: '14567890-0',
    username: 'Candidato',
    email: 'candidato1@test.cl',
    rol: 'Usuario',
    passwordHash: 'nuevo123',
    created_at: new Date().toISOString(),
  },
  {
    id: 'b0000000-0000-0000-0000-000000000002',
    rut: '16452890-1',
    username: 'carolina_matthei',
    email: 'candidato2@test.cl',
    rol: 'Usuario',
    passwordHash: 'nuevo123',
    created_at: new Date().toISOString(),
  },
  {
    id: 'b0000000-0000-0000-0000-000000000003',
    rut: '15000005-K',
    username: 'rodrigo_silva',
    email: 'candidato3@test.cl',
    rol: 'Usuario',
    passwordHash: 'nuevo123',
    created_at: new Date().toISOString(),
  },
  {
    id: 'b0000000-0000-0000-0000-000000000004',
    rut: '13961491-7',
    username: 'blanger',
    email: 'blanger@gmail.com',
    rol: 'Usuario',
    passwordHash: 'tuty1386',
    created_at: new Date().toISOString(),
  },
];

const DEFAULT_DATOS: DatosPersonales[] = [
  {
    rut: '13961491-7',
    user_id: 'b0000000-0000-0000-0000-000000000004',
    nombres: 'Bruno',
    apellido_paterno: 'Langer',
    apellido_materno: '',
    fec_nacimiento: '1985-04-12',
    nacionalidad: 'Chilena',
    genero: 'Masculino',
    pais: 'Chile',
    region: 'Metropolitana de Santiago',
    comuna: 'Las Condes',
    ciudad: 'Santiago',
    direccion: 'Av. Apoquindo 4501',
    email: 'blanger@gmail.com',
    numero_cel: '+56 9 9123 4567',
  },
  {
    rut: '14567890-0',
    user_id: 'b0000000-0000-0000-0000-000000000001',
    nombres: 'Gonzalo Andrés',
    apellido_paterno: 'Pérez',
    apellido_materno: 'Lagos',
    fec_nacimiento: '1985-04-12',
    nacionalidad: 'Chilena',
    genero: 'Masculino',
    pais: 'Chile',
    region: 'Metropolitana de Santiago',
    comuna: 'Las Condes',
    ciudad: 'Santiago',
    direccion: 'Av. Apoquindo 4501',
    email: 'candidato1@test.cl',
    numero_cel: '+56 9 9123 4567',
  },
  {
    rut: '16452890-1',
    user_id: 'b0000000-0000-0000-0000-000000000002',
    nombres: 'Carolina Paz',
    apellido_paterno: 'Matthei',
    apellido_materno: 'García',
    fec_nacimiento: '1988-09-23',
    nacionalidad: 'Chilena',
    genero: 'Femenino',
    pais: 'Chile',
    region: 'Metropolitana de Santiago',
    comuna: 'Providencia',
    ciudad: 'Santiago',
    direccion: 'Av. Pedro de Valdivia 1200',
    email: 'candidato2@test.cl',
    numero_cel: '+56 9 8234 5678',
  },
  {
    rut: '15000005-K',
    user_id: 'b0000000-0000-0000-0000-000000000003',
    nombres: 'Rodrigo Esteban',
    apellido_paterno: 'Silva',
    apellido_materno: 'Valenzuela',
    fec_nacimiento: '1983-11-05',
    nacionalidad: 'Chilena',
    genero: 'Masculino',
    pais: 'Chile',
    region: 'Valparaíso',
    comuna: 'Viña del Mar',
    ciudad: 'Viña del Mar',
    direccion: 'Calle 1 Norte 540',
    email: 'candidato3@test.cl',
    numero_cel: '+56 9 7345 6789',
  },
];

const DEFAULT_POSTITULOS: Postitulo[] = [
  {
    id: 'p1',
    rut: '13961491-7',
    pos_pais: 'Chile',
    pos_tipo_institucion: 'Universidad',
    pos_institucion: 'Pontificia Universidad Católica',
    pos_titulo: 'Magíster en Tecnologías de Información y Gestión',
    pos_area_estudio: 'Tecnología',
    pos_tipo_postitulo: 'Magister',
    pos_horas: 480,
  },
  {
    id: 'p2',
    rut: '13961491-7',
    pos_pais: 'Chile',
    pos_tipo_institucion: 'Universidad',
    pos_institucion: 'Universidad de Chile',
    pos_titulo: 'Diplomado en Ciberseguridad y Políticas Públicas',
    pos_area_estudio: 'Tecnología',
    pos_tipo_postitulo: 'Diploma',
    pos_horas: 120,
  },
  {
    id: 'p3',
    rut: '16452890-1',
    pos_pais: 'Chile',
    pos_tipo_institucion: 'Universidad',
    pos_institucion: 'Universidad de los Andes',
    pos_titulo: 'Magíster en Derecho Constitucional',
    pos_area_estudio: 'Derecho',
    pos_tipo_postitulo: 'Magister',
    pos_horas: 520,
  },
  {
    id: 'p4',
    rut: '16452890-1',
    pos_pais: 'España',
    pos_tipo_institucion: 'Universidad',
    pos_institucion: 'Universidad de Salamanca',
    pos_titulo: 'Especialización en Derecho Administrativo',
    pos_area_estudio: 'Derecho',
    pos_tipo_postitulo: 'Especialización',
    pos_horas: 200,
  },
  {
    id: 'p5',
    rut: '15000005-K',
    pos_pais: 'Chile',
    pos_tipo_institucion: 'Universidad',
    pos_institucion: 'Universidad Adolfo Ibáñez',
    pos_titulo: 'Magíster en Gestión y Políticas Públicas',
    pos_area_estudio: 'Administración Pública',
    pos_tipo_postitulo: 'Magister',
    pos_horas: 600,
  },
];

const DEFAULT_EXPERIENCIAS: ExperienciaLaboral[] = [
  {
    id: 'e1',
    rut: '13961491-7',
    exp_empresa: 'Ministerio de Hacienda',
    exp_cargo: 'Jefe de Proyectos TI',
    exp_tipo_cargo: 'Jefatura / Dirección',
    exp_descripcion: 'Liderazgo de proyectos de modernización tecnológica e interoperabilidad estatal.',
    exp_area_trabajo: 'Tecnología',
    exp_personas_cargo: 8,
    exp_rel_laboral: 'Contrata',
    exp_inicio: '03/2021',
    exp_fin: 'Presente',
    exp_rubro: 'Sector Público',
    exp_pais: 'Chile',
    exp_region: 'Metropolitana de Santiago',
  },
  {
    id: 'e2',
    rut: '13961491-7',
    exp_empresa: 'Entel S.A.',
    exp_cargo: 'Arquitecto de Soluciones Cloud',
    exp_tipo_cargo: 'Especialista / Profesional',
    exp_area_trabajo: 'Tecnología',
    exp_personas_cargo: 0,
    exp_rel_laboral: 'Código del Trabajo',
    exp_inicio: '01/2017',
    exp_fin: '02/2021',
    exp_rubro: 'Telecomunicaciones',
    exp_pais: 'Chile',
    exp_region: 'Metropolitana de Santiago',
  },
  {
    id: 'e3',
    rut: '16452890-1',
    exp_empresa: 'Estudio Jurídico Silva & Cía',
    exp_cargo: 'Abogada Senior Litigios',
    exp_tipo_cargo: 'Especialista / Profesional',
    exp_area_trabajo: 'Legal / Jurídico',
    exp_personas_cargo: 3,
    exp_rel_laboral: 'Código del Trabajo',
    exp_inicio: '05/2019',
    exp_fin: 'Presente',
    exp_rubro: 'Servicios Legales',
    exp_pais: 'Chile',
    exp_region: 'Metropolitana de Santiago',
  },
  {
    id: 'e4',
    rut: '16452890-1',
    exp_empresa: 'Municipalidad de Vitacura',
    exp_cargo: 'Asesora Jurídica de Gabinete',
    exp_tipo_cargo: 'Asesoría',
    exp_area_trabajo: 'Legal / Jurídico',
    exp_personas_cargo: 0,
    exp_rel_laboral: 'Honorarios',
    exp_inicio: '03/2015',
    exp_fin: '04/2019',
    exp_rubro: 'Sector Público',
    exp_pais: 'Chile',
    exp_region: 'Metropolitana de Santiago',
  },
  {
    id: 'e5',
    rut: '15000005-K',
    exp_empresa: 'Gobierno Regional de Valparaíso',
    exp_cargo: 'Director de Administración y Finanzas',
    exp_tipo_cargo: 'Jefatura / Dirección',
    exp_area_trabajo: 'Administración / Finanzas',
    exp_personas_cargo: 25,
    exp_rel_laboral: 'Titular',
    exp_inicio: '08/2018',
    exp_fin: 'Presente',
    exp_rubro: 'Sector Público',
    exp_pais: 'Chile',
    exp_region: 'Valparaíso',
  },
  {
    id: 'e6',
    rut: '15000005-K',
    exp_empresa: 'Subsecretaría de Desarrollo Regional (SUBDERE)',
    exp_cargo: 'Analista de Presupuesto',
    exp_tipo_cargo: 'Analista',
    exp_area_trabajo: 'Administración / Finanzas',
    exp_personas_cargo: 0,
    exp_rel_laboral: 'Contrata',
    exp_inicio: '03/2012',
    exp_fin: '07/2018',
    exp_rubro: 'Sector Público',
    exp_pais: 'Chile',
    exp_region: 'Metropolitana de Santiago',
  },
];

class MockDataStore {
  private getStorage<T>(key: string, defaultVal: T): T {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultVal;
    } catch {
      return defaultVal;
    }
  }

  private setStorage<T>(key: string, value: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      console.warn('LocalStorage error:', err);
    }
  }

  getUsers(): StoredUser[] {
    const stored = this.getStorage<StoredUser[]>(STORAGE_USERS_KEY, DEFAULT_USERS);
    return stored.map(u => {
      if (u.rut) return u;
      const defaultMatch = DEFAULT_USERS.find(
        d => d.id === u.id || d.username.toLowerCase() === u.username.toLowerCase()
      );
      return defaultMatch?.rut ? { ...u, rut: defaultMatch.rut } : u;
    });
  }

  saveUsers(users: StoredUser[]): void {
    this.setStorage(STORAGE_USERS_KEY, users);
  }

  getDatosPersonales(): DatosPersonales[] {
    return this.getStorage<DatosPersonales[]>(STORAGE_DATOS_KEY, DEFAULT_DATOS);
  }

  saveDatosPersonales(datos: DatosPersonales[]): void {
    this.setStorage(STORAGE_DATOS_KEY, datos);
  }

  getPostitulos(): Postitulo[] {
    return this.getStorage<Postitulo[]>(STORAGE_POSTITULOS_KEY, DEFAULT_POSTITULOS);
  }

  savePostitulos(pos: Postitulo[]): void {
    this.setStorage(STORAGE_POSTITULOS_KEY, pos);
  }

  getExperiencias(): ExperienciaLaboral[] {
    return this.getStorage<ExperienciaLaboral[]>(STORAGE_EXPERIENCIAS_KEY, DEFAULT_EXPERIENCIAS);
  }

  saveExperiencias(exp: ExperienciaLaboral[]): void {
    this.setStorage(STORAGE_EXPERIENCIAS_KEY, exp);
  }

  getCurrentSessionUser(): UserProfile | null {
    return this.getStorage<UserProfile | null>(STORAGE_CURRENT_USER_KEY, null);
  }

  setCurrentSessionUser(user: UserProfile | null): void {
    this.setStorage(STORAGE_CURRENT_USER_KEY, user);
  }

  getClicsLogs(): CandidateClickLogEntry[] {
    return this.getStorage<CandidateClickLogEntry[]>(STORAGE_CLICS_KEY, []);
  }

  saveClicsLogs(logs: CandidateClickLogEntry[]): void {
    this.setStorage(STORAGE_CLICS_KEY, logs);
  }

  addClicLog(entry: CandidateClickLogEntry): void {
    const logs = this.getClicsLogs();
    logs.unshift(entry);
    this.saveClicsLogs(logs);
  }

  getUserLoginLogs(): UserLoginLogEntry[] {
    return this.getStorage<UserLoginLogEntry[]>(STORAGE_LOGINS_KEY, []);
  }

  saveUserLoginLogs(logs: UserLoginLogEntry[]): void {
    this.setStorage(STORAGE_LOGINS_KEY, logs);
  }

  addUserLoginLog(entry: UserLoginLogEntry): void {
    const logs = this.getUserLoginLogs();
    logs.unshift(entry);
    this.saveUserLoginLogs(logs);
  }
}

export const mockStore = new MockDataStore();
