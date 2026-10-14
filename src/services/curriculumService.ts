import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';
import { DatosPersonales, Postitulo, ExperienciaLaboral } from '../types/curriculum.types';
import { mockStore } from './mockDataStore';
import { validateRun } from '../utils/runValidator';

export class CurriculumService {
  // --------------------------------------------------------------------------
  // DATOS PERSONALES
  // --------------------------------------------------------------------------

  /**
   * Obtiene los datos personales del usuario actual
   */
  static async getDatosPersonales(userId: string): Promise<DatosPersonales | null> {
    if (!userId) return null;

    const client = getSupabaseClient();
    if (isSupabaseConfigured && client) {
      try {
        const { data, error } = await client
          .from('datos_personales')
          .select('*')
          .eq('user_id', userId)
          .maybeSingle();

        if (error) {
          console.warn('Error fetching datos_personales from Supabase:', error);
        } else if (data) {
          return data;
        }
      } catch (err) {
        console.warn('Fallback datos personales:', err);
      }
    }

    const all = mockStore.getDatosPersonales();
    return all.find(d => d.user_id === userId) || null;
  }

  /**
   * Guarda o actualiza los datos personales
   */
  static async upsertDatosPersonales(
    userId: string,
    datos: Partial<DatosPersonales>
  ): Promise<DatosPersonales> {
    if (!userId) throw new Error('Usuario no autenticado');
    if (!datos.rut) throw new Error('El RUN es obligatorio');

    // Validación Módulo 11 de RUN chileno
    const runValidation = validateRun(datos.rut);
    if (!runValidation.isValid) {
      throw new Error(runValidation.error || 'RUN chileno inválido');
    }

    const standardRut = runValidation.cleanRun; // Formato XXXXXXXX-Y

    const recordToSave: DatosPersonales = {
      rut: standardRut,
      user_id: userId,
      nombres: datos.nombres || '',
      apellido_paterno: datos.apellido_paterno || '',
      apellido_materno: datos.apellido_materno || '',
      fec_nacimiento: datos.fec_nacimiento || '',
      nacionalidad: datos.nacionalidad || 'Chilena',
      genero: datos.genero || '',
      pais: datos.pais || 'Chile',
      region: datos.region || '',
      comuna: datos.comuna || '',
      ciudad: datos.ciudad || '',
      direccion: datos.direccion || '',
      email: datos.email || '',
      email_2: datos.email_2 || '',
      ...(datos.password ? { password: datos.password } : {}),
      numero_cel: datos.numero_cel || '',
      fono_fijo: datos.fono_fijo || '',
      autorizo: datos.autorizo ?? true,
      he_leido: datos.he_leido ?? true,
      updated_at: new Date().toISOString(),
    };

    const client = getSupabaseClient();
    if (isSupabaseConfigured && client) {
      try {
        // Verificar si el RUN pertenece a otro usuario
        const { data: existingWithRut } = await client
          .from('datos_personales')
          .select('user_id')
          .eq('rut', standardRut)
          .maybeSingle();

        if (existingWithRut && existingWithRut.user_id !== userId) {
          throw new Error('Este RUN ya se encuentra registrado por otro usuario');
        }

        const { data, error } = await client
          .from('datos_personales')
          .upsert(recordToSave, { onConflict: 'rut' })
          .select()
          .single();

        if (error) {
          throw new Error(error.message);
        }

        if (datos.password) {
          await client
            .from('perfiles_usuarios')
            .update({ password: datos.password })
            .eq('id', userId);
        }

        return data;
      } catch (err: any) {
        if (err.message && !err.message.includes('fetch')) {
          throw err;
        }
        console.warn('Fallback a almacenamiento local para datos personales:', err);
      }
    }

    // Almacenamiento local
    const all = mockStore.getDatosPersonales();
    const existingIndex = all.findIndex(d => d.rut === standardRut || d.user_id === userId);

    if (existingIndex >= 0) {
      // Si el rut existe pero pertenece a otro usuario
      if (all[existingIndex].user_id && all[existingIndex].user_id !== userId) {
        throw new Error('Este RUN ya se encuentra registrado por otro usuario');
      }
      all[existingIndex] = { ...all[existingIndex], ...recordToSave };
    } else {
      all.push(recordToSave);
    }

    mockStore.saveDatosPersonales(all);
    return recordToSave;
  }

  // --------------------------------------------------------------------------
  // POSTÍTULOS
  // --------------------------------------------------------------------------

  static async getPostitulos(rut: string): Promise<Postitulo[]> {
    if (!rut) return [];

    const client = getSupabaseClient();
    if (isSupabaseConfigured && client) {
      try {
        const { data, error } = await client
          .from('postitulos')
          .select('*')
          .eq('rut', rut)
          .order('created_at', { ascending: false });

        if (!error && data) return data;
      } catch (err) {
        console.warn('Fallback postitulos:', err);
      }
    }

    return mockStore.getPostitulos().filter(p => p.rut === rut);
  }

  static async savePostitulo(rut: string, postitulo: Partial<Postitulo>): Promise<Postitulo> {
    if (!rut) throw new Error('Debe guardar sus datos personales y RUN antes de agregar postítulos');
    if (!postitulo.pos_titulo || !postitulo.pos_institucion || !postitulo.pos_area_estudio) {
      throw new Error('Título, institución y área de estudio son obligatorios');
    }

    const isUuid = Boolean(postitulo.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(postitulo.id));

    const payload: Record<string, any> = {
      rut,
      pos_pais: postitulo.pos_pais || 'Chile',
      pos_tipo_institucion: postitulo.pos_tipo_institucion || 'Universidad',
      pos_institucion: postitulo.pos_institucion,
      pos_titulo: postitulo.pos_titulo,
      pos_area_estudio: postitulo.pos_area_estudio,
      pos_tipo_postitulo: postitulo.pos_tipo_postitulo || 'Diploma',
      pos_horas: postitulo.pos_horas ? Number(postitulo.pos_horas) : null,
    };

    if (isUuid) {
      payload.id = postitulo.id;
    }

    const client = getSupabaseClient();
    if (isSupabaseConfigured && client) {
      try {
        let savedData: Postitulo | null = null;
        if (isUuid) {
          const { data, error } = await client
            .from('postitulos')
            .update(payload)
            .eq('id', postitulo.id!)
            .select()
            .single();

          if (error) throw new Error(error.message);
          savedData = data;
        } else {
          const { data, error } = await client
            .from('postitulos')
            .insert(payload)
            .select()
            .single();

          if (error) throw new Error(error.message);
          savedData = data;
        }

        if (savedData) {
          const all = mockStore.getPostitulos();
          const idx = all.findIndex(p => p.id === savedData!.id);
          if (idx >= 0) all[idx] = savedData;
          else all.unshift(savedData);
          mockStore.savePostitulos(all);
          return savedData;
        }
      } catch (err: any) {
        console.error('Error guardando postitulo en Supabase:', err);
        throw err;
      }
    }

    const fallbackItem: Postitulo = {
      id: postitulo.id || 'pos_' + Date.now(),
      rut,
      pos_pais: postitulo.pos_pais || 'Chile',
      pos_tipo_institucion: postitulo.pos_tipo_institucion || 'Universidad',
      pos_institucion: postitulo.pos_institucion,
      pos_titulo: postitulo.pos_titulo,
      pos_area_estudio: postitulo.pos_area_estudio,
      pos_tipo_postitulo: postitulo.pos_tipo_postitulo || 'Diploma',
      pos_horas: postitulo.pos_horas ? Number(postitulo.pos_horas) : null,
      created_at: postitulo.created_at || new Date().toISOString(),
    };

    const all = mockStore.getPostitulos();
    const idx = all.findIndex(p => p.id === fallbackItem.id);
    if (idx >= 0) all[idx] = fallbackItem;
    else all.unshift(fallbackItem);
    mockStore.savePostitulos(all);
    return fallbackItem;
  }

  static async deletePostitulo(id: string): Promise<void> {
    const client = getSupabaseClient();
    if (isSupabaseConfigured && client) {
      try {
        const { error } = await client.from('postitulos').delete().eq('id', id);
        if (error) throw new Error(error.message);
      } catch (err) {
        console.error('Error eliminando en Supabase:', err);
      }
    }

    const all = mockStore.getPostitulos().filter(p => p.id !== id);
    mockStore.savePostitulos(all);
  }

  // --------------------------------------------------------------------------
  // EXPERIENCIA LABORAL
  // --------------------------------------------------------------------------

  static async getExperiencias(rut: string): Promise<ExperienciaLaboral[]> {
    if (!rut) return [];

    const client = getSupabaseClient();
    if (isSupabaseConfigured && client) {
      try {
        const { data, error } = await client
          .from('experiencia_laboral')
          .select('*')
          .eq('rut', rut)
          .order('created_at', { ascending: false });

        if (!error && data) return data;
      } catch (err) {
        console.warn('Fallback experiencias:', err);
      }
    }

    return mockStore.getExperiencias().filter(e => e.rut === rut);
  }

  static async saveExperiencia(rut: string, exp: Partial<ExperienciaLaboral>): Promise<ExperienciaLaboral> {
    if (!rut) throw new Error('Debe guardar sus datos personales y RUN antes de agregar experiencia');
    if (!exp.exp_empresa || !exp.exp_cargo || !exp.exp_area_trabajo || !exp.exp_inicio || !exp.exp_fin) {
      throw new Error('Empresa, cargo, área, fecha de inicio y fin son obligatorios');
    }

    const isUuid = Boolean(exp.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(exp.id));

    const payload: Record<string, any> = {
      rut,
      exp_empresa: exp.exp_empresa,
      exp_cargo: exp.exp_cargo,
      exp_tipo_cargo: exp.exp_tipo_cargo || '',
      exp_descripcion: exp.exp_descripcion ? exp.exp_descripcion.trim().slice(0, 200) : null,
      exp_area_trabajo: exp.exp_area_trabajo,
      exp_personas_cargo: exp.exp_personas_cargo ? Number(exp.exp_personas_cargo) : 0,
      exp_rel_laboral: exp.exp_rel_laboral || 'Código del Trabajo',
      exp_inicio: exp.exp_inicio,
      exp_fin: exp.exp_fin,
      exp_rubro: exp.exp_rubro || '',
      exp_pais: exp.exp_pais || 'Chile',
      exp_region: exp.exp_region || '',
    };

    if (isUuid) {
      payload.id = exp.id;
    }

    const client = getSupabaseClient();
    if (isSupabaseConfigured && client) {
      try {
        let savedData: ExperienciaLaboral | null = null;
        if (isUuid) {
          const { data, error } = await client
            .from('experiencia_laboral')
            .update(payload)
            .eq('id', exp.id!)
            .select()
            .single();

          if (error) throw new Error(error.message);
          savedData = data;
        } else {
          const { data, error } = await client
            .from('experiencia_laboral')
            .insert(payload)
            .select()
            .single();

          if (error) throw new Error(error.message);
          savedData = data;
        }

        if (savedData) {
          const all = mockStore.getExperiencias();
          const idx = all.findIndex(e => e.id === savedData!.id);
          if (idx >= 0) all[idx] = savedData;
          else all.unshift(savedData);
          mockStore.saveExperiencias(all);
          return savedData;
        }
      } catch (err: any) {
        console.error('Error guardando experiencia en Supabase:', err);
        throw err;
      }
    }

    const fallbackItem: ExperienciaLaboral = {
      id: exp.id || 'exp_' + Date.now(),
      rut,
      exp_empresa: exp.exp_empresa,
      exp_cargo: exp.exp_cargo,
      exp_tipo_cargo: exp.exp_tipo_cargo || '',
      exp_descripcion: exp.exp_descripcion ? exp.exp_descripcion.trim().slice(0, 200) : '',
      exp_area_trabajo: exp.exp_area_trabajo,
      exp_personas_cargo: exp.exp_personas_cargo ? Number(exp.exp_personas_cargo) : 0,
      exp_rel_laboral: exp.exp_rel_laboral || 'Código del Trabajo',
      exp_inicio: exp.exp_inicio,
      exp_fin: exp.exp_fin,
      exp_rubro: exp.exp_rubro || '',
      exp_pais: exp.exp_pais || 'Chile',
      exp_region: exp.exp_region || '',
      created_at: exp.created_at || new Date().toISOString(),
    };

    const all = mockStore.getExperiencias();
    const idx = all.findIndex(e => e.id === fallbackItem.id);
    if (idx >= 0) all[idx] = fallbackItem;
    else all.unshift(fallbackItem);
    mockStore.saveExperiencias(all);
    return fallbackItem;
  }

  static async deleteExperiencia(id: string): Promise<void> {
    const client = getSupabaseClient();
    if (isSupabaseConfigured && client) {
      try {
        const { error } = await client.from('experiencia_laboral').delete().eq('id', id);
        if (error) throw new Error(error.message);
      } catch (err) {
        console.error('Error eliminando experiencia en Supabase:', err);
      }
    }

    const all = mockStore.getExperiencias().filter(e => e.id !== id);
    mockStore.saveExperiencias(all);
  }
}
