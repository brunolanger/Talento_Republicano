import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';
import { DatosPersonales, Postitulo, ExperienciaLaboral } from '../types/curriculum.types';
import { mockStore } from './mockDataStore';
import { validateRun, formatRunInput } from '../utils/runValidator';
import { sortExperienciasDesc, sortPostitulosDesc } from '../utils/dateCalculator';

export class CurriculumService {
  // --------------------------------------------------------------------------
  // DATOS PERSONALES (Aislamiento estricto por usuario / RUT autenticado)
  // --------------------------------------------------------------------------

  /**
   * Obtiene exclusivamente los datos personales del candidato autenticado
   */
  static async getDatosPersonales(userId: string, rut?: string): Promise<DatosPersonales | null> {
    if (!userId && !rut) return null;

    const normalizedRut = rut ? formatRunInput(rut.trim()).toUpperCase() : '';
    const client = getSupabaseClient();

    if (isSupabaseConfigured && client) {
      try {
        // 1. Buscar por el RUT asignado al perfil autenticado (fuente de verdad en perfiles_usuarios)
        if (normalizedRut) {
          const { data: byRut, error: rutError } = await client
            .from('datos_personales')
            .select('*')
            .ilike('rut', normalizedRut)
            .maybeSingle();

          if (!rutError && byRut) {
            // Si el registro aún no tenía user_id vinculado, vincularlo al usuario actual
            if (!byRut.user_id && userId) {
              await client
                .from('datos_personales')
                .update({ user_id: userId })
                .eq('rut', byRut.rut);
              byRut.user_id = userId;
            }
            return byRut;
          }
        }

        // 2. Fallback por user_id únicamente para el propio usuario autenticado
        if (userId) {
          const { data, error } = await client
            .from('datos_personales')
            .select('*')
            .eq('user_id', userId)
            .maybeSingle();

          if (!error && data) {
            if (normalizedRut && data.rut.toUpperCase() !== normalizedRut) {
              // No permitir cruzar datos de otro RUT distinto al del perfil autenticado
              return null;
            }
            return data;
          }
        }
      } catch (err) {
        console.warn('Fallback datos personales:', err);
      }
    }

    const all = mockStore.getDatosPersonales();
    return (
      all.find(
        d =>
          (normalizedRut && d.rut.toUpperCase() === normalizedRut) ||
          (!normalizedRut && d.user_id === userId)
      ) || null
    );
  }

  /**
   * Guarda o actualiza exclusivamente los datos personales del usuario autenticado
   */
  static async upsertDatosPersonales(
    userId: string,
    datos: Partial<DatosPersonales>,
    authenticatedRut?: string
  ): Promise<DatosPersonales> {
    if (!userId) throw new Error('Usuario no autenticado');

    const effectiveInputRut = datos.rut || authenticatedRut || '';
    if (!effectiveInputRut) throw new Error('El RUN es obligatorio');

    // Validación Módulo 11 de RUN chileno
    const runValidation = validateRun(effectiveInputRut);
    const standardRut = runValidation.isValid
      ? runValidation.cleanRun
      : formatRunInput(effectiveInputRut.trim()).toUpperCase();

    if (!standardRut) {
      throw new Error(runValidation.error || 'RUN chileno inválido');
    }

    // Restricción de seguridad: el candidato solo puede modificar su propio RUT
    if (authenticatedRut) {
      const normalizedAuthRut = formatRunInput(authenticatedRut.trim()).toUpperCase();
      if (normalizedAuthRut && standardRut.toUpperCase() !== normalizedAuthRut) {
        throw new Error('No tiene permisos para ver ni modificar la información de otro candidato');
      }
    }

    const cleanFecNacimiento =
      datos.fec_nacimiento && datos.fec_nacimiento.trim() !== ''
        ? datos.fec_nacimiento.trim()
        : undefined;

    const recordToSave: DatosPersonales = {
      rut: standardRut,
      user_id: userId,
      nombres: (datos.nombres || '').trim(),
      apellido_paterno: (datos.apellido_paterno || '').trim(),
      apellido_materno: (datos.apellido_materno || '').trim(),
      fec_nacimiento: cleanFecNacimiento,
      nacionalidad: datos.nacionalidad || 'Chilena',
      genero: datos.genero || '',
      pais: datos.pais || 'Chile',
      region: datos.region || 'La Araucanía',
      comuna: datos.comuna || '',
      ciudad: datos.ciudad || '',
      direccion: (datos.direccion || '').trim(),
      email: (datos.email || '').trim(),
      email_2: (datos.email_2 || datos.email || '').trim(),
      ...(datos.password ? { password: datos.password } : {}),
      numero_cel: (datos.numero_cel || '').trim(),
      fono_fijo: (datos.fono_fijo || '').trim(),
      autorizo: typeof datos.autorizo === 'boolean' ? datos.autorizo : (datos.autorizo ?? false),
      he_leido: typeof datos.he_leido === 'boolean' ? datos.he_leido : (datos.he_leido ?? false),
      updated_at: new Date().toISOString(),
    };

    // Payload para PostgreSQL asegurando que fec_nacimiento sea null si está vacío (evita error en columna DATE)
    const dbPayload: Record<string, any> = {
      ...recordToSave,
      fec_nacimiento: cleanFecNacimiento ?? null,
    };

    const client = getSupabaseClient();
    if (isSupabaseConfigured && client) {
      try {
        // Verificar si el RUN pertenece a otro usuario en datos_personales
        const { data: existingWithRut } = await client
          .from('datos_personales')
          .select('user_id, rut')
          .ilike('rut', standardRut)
          .maybeSingle();

        if (
          existingWithRut &&
          existingWithRut.user_id &&
          existingWithRut.user_id !== userId
        ) {
          throw new Error('No tiene permisos para modificar los datos de otro candidato');
        }

        const { data, error } = await client
          .from('datos_personales')
          .upsert(dbPayload, { onConflict: 'rut' })
          .select()
          .single();

        if (error) {
          throw new Error(error.message);
        }

        // Sincronizar email en perfiles_usuarios solo para el usuario autenticado
        const profileUpdate: Record<string, string> = {
          rut: standardRut,
          email: recordToSave.email || '',
        };
        await client
          .from('perfiles_usuarios')
          .update(profileUpdate)
          .eq('id', userId);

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
      if (all[existingIndex].user_id && all[existingIndex].user_id !== userId) {
        throw new Error('No tiene permisos para modificar los datos de otro candidato');
      }
      all[existingIndex] = { ...all[existingIndex], ...recordToSave };
    } else {
      all.push(recordToSave);
    }

    mockStore.saveDatosPersonales(all);
    return recordToSave;
  }

  /**
   * Actualiza la autorización expresa del candidato para búsquedas profesionales
   * y la Declaración de veracidad (`he_leido`).
   */
  static async updateSearchAuthorization(
    userId: string,
    rut: string,
    autorizo: boolean,
    veracidad: boolean = true
  ): Promise<DatosPersonales> {
    if (!rut) throw new Error('El RUN es obligatorio');
    const standardRut = formatRunInput(rut.trim()).toUpperCase();
    const client = getSupabaseClient();

    if (isSupabaseConfigured && client) {
      try {
        const { data, error } = await client
          .from('datos_personales')
          .update({
            autorizo,
            he_leido: veracidad,
            updated_at: new Date().toISOString(),
          })
          .ilike('rut', standardRut)
          .select()
          .single();

        if (error) {
          throw new Error(error.message || 'Error al actualizar autorización en base de datos');
        }
        return data;
      } catch (err: any) {
        if (err.message && !err.message.includes('fetch')) {
          throw err;
        }
        console.warn('Fallback a almacenamiento local para actualización de autorización:', err);
      }
    }

    // Almacenamiento local (mock)
    const all = mockStore.getDatosPersonales();
    const existingIndex = all.findIndex(
      d => d.rut.toUpperCase() === standardRut || (userId && d.user_id === userId)
    );

    if (existingIndex >= 0) {
      all[existingIndex] = {
        ...all[existingIndex],
        autorizo,
        he_leido: veracidad,
        updated_at: new Date().toISOString(),
      };
      mockStore.saveDatosPersonales(all);
      return all[existingIndex];
    }

    throw new Error('No se encontró el registro de datos personales para este usuario');
  }

  // --------------------------------------------------------------------------
  // POSTÍTULOS (Aislamiento estricto por RUT del candidato autenticado)
  // --------------------------------------------------------------------------

  static async getPostitulos(rut: string): Promise<Postitulo[]> {
    if (!rut) return [];
    const cleanRut = formatRunInput(rut.trim()).toUpperCase();

    const client = getSupabaseClient();
    if (isSupabaseConfigured && client) {
      try {
        const { data, error } = await client
          .from('postitulos')
          .select('*')
          .ilike('rut', cleanRut)
          .order('created_at', { ascending: false });

        if (!error && data) return sortPostitulosDesc(data);
      } catch (err) {
        console.warn('Fallback postitulos:', err);
      }
    }

    return sortPostitulosDesc(
      mockStore.getPostitulos().filter(p => p.rut.toUpperCase() === cleanRut)
    );
  }

  static async savePostitulo(rut: string, postitulo: Partial<Postitulo>): Promise<Postitulo> {
    if (!rut) throw new Error('Debe guardar sus datos personales y RUN antes de agregar postítulos');
    if (!postitulo.pos_titulo || !postitulo.pos_institucion || !postitulo.pos_area_estudio) {
      throw new Error('Título, institución y área de estudio son obligatorios');
    }

    const cleanRut = formatRunInput(rut.trim()).toUpperCase();
    const isUuid = Boolean(postitulo.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(postitulo.id));

    const effectiveEstado = postitulo.pos_estado || 'Titulado';
    const allowsAnio = effectiveEstado === 'Titulado' || effectiveEstado === 'Egresado';
    const effectiveAnio = allowsAnio && postitulo.pos_anio ? Number(postitulo.pos_anio) : null;

    const payload: Record<string, any> = {
      rut: cleanRut,
      pos_pais: postitulo.pos_pais || 'Chile',
      pos_tipo_institucion: postitulo.pos_tipo_institucion || 'Universidad',
      pos_institucion: postitulo.pos_institucion,
      pos_titulo: postitulo.pos_titulo,
      pos_area_estudio: postitulo.pos_area_estudio,
      pos_tipo_postitulo: postitulo.pos_tipo_postitulo || 'Diploma',
      pos_estado: effectiveEstado,
      pos_anio: effectiveAnio,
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
            .ilike('rut', cleanRut)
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
      rut: cleanRut,
      pos_pais: postitulo.pos_pais || 'Chile',
      pos_tipo_institucion: postitulo.pos_tipo_institucion || 'Universidad',
      pos_institucion: postitulo.pos_institucion,
      pos_titulo: postitulo.pos_titulo,
      pos_area_estudio: postitulo.pos_area_estudio,
      pos_tipo_postitulo: postitulo.pos_tipo_postitulo || 'Diploma',
      pos_estado: effectiveEstado,
      pos_anio: effectiveAnio,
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

  static async deletePostitulo(id: string, rut?: string): Promise<void> {
    const client = getSupabaseClient();
    if (isSupabaseConfigured && client) {
      try {
        let query = client.from('postitulos').delete().eq('id', id);
        if (rut) {
          query = query.ilike('rut', formatRunInput(rut.trim()).toUpperCase());
        }
        const { error } = await query;
        if (error) throw new Error(error.message);
      } catch (err) {
        console.error('Error eliminando en Supabase:', err);
      }
    }

    const all = mockStore.getPostitulos().filter(p => p.id !== id);
    mockStore.savePostitulos(all);
  }

  // --------------------------------------------------------------------------
  // EXPERIENCIA LABORAL (Aislamiento estricto por RUT del candidato autenticado)
  // --------------------------------------------------------------------------

  static async getExperiencias(rut: string): Promise<ExperienciaLaboral[]> {
    if (!rut) return [];
    const cleanRut = formatRunInput(rut.trim()).toUpperCase();

    const client = getSupabaseClient();
    if (isSupabaseConfigured && client) {
      try {
        const { data, error } = await client
          .from('experiencia_laboral')
          .select('*')
          .ilike('rut', cleanRut)
          .order('created_at', { ascending: false });

        if (!error && data) return sortExperienciasDesc(data);
      } catch (err) {
        console.warn('Fallback experiencias:', err);
      }
    }

    return sortExperienciasDesc(
      mockStore.getExperiencias().filter(e => e.rut.toUpperCase() === cleanRut)
    );
  }

  static async saveExperiencia(rut: string, exp: Partial<ExperienciaLaboral>): Promise<ExperienciaLaboral> {
    if (!rut) throw new Error('Debe guardar sus datos personales y RUN antes de agregar experiencia');
    if (!exp.exp_empresa || !exp.exp_cargo || !exp.exp_area_trabajo || !exp.exp_rubro || !exp.exp_inicio || !exp.exp_fin) {
      throw new Error('Empresa, cargo, área de trabajo, sector económico, fecha de inicio y fin son obligatorios');
    }

    const cleanRut = formatRunInput(rut.trim()).toUpperCase();
    const isUuid = Boolean(exp.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(exp.id));

    const payload: Record<string, any> = {
      rut: cleanRut,
      exp_empresa: exp.exp_empresa,
      exp_cargo: exp.exp_cargo,
      exp_tipo_cargo: exp.exp_tipo_cargo || '',
      exp_descripcion: exp.exp_descripcion ? exp.exp_descripcion.trim().slice(0, 400) : null,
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
            .ilike('rut', cleanRut)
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
      rut: cleanRut,
      exp_empresa: exp.exp_empresa,
      exp_cargo: exp.exp_cargo,
      exp_tipo_cargo: exp.exp_tipo_cargo || '',
      exp_descripcion: exp.exp_descripcion ? exp.exp_descripcion.trim().slice(0, 400) : '',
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

  static async deleteExperiencia(id: string, rut?: string): Promise<void> {
    const client = getSupabaseClient();
    if (isSupabaseConfigured && client) {
      try {
        let query = client.from('experiencia_laboral').delete().eq('id', id);
        if (rut) {
          query = query.ilike('rut', formatRunInput(rut.trim()).toUpperCase());
        }
        const { error } = await query;
        if (error) throw new Error(error.message);
      } catch (err) {
        console.error('Error eliminando experiencia en Supabase:', err);
      }
    }

    const all = mockStore.getExperiencias().filter(e => e.id !== id);
    mockStore.saveExperiencias(all);
  }
}
