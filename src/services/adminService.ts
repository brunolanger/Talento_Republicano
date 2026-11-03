import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';
import { CompleteCandidateProfile, DatosPersonales, Postitulo, ExperienciaLaboral } from '../types/curriculum.types';
import { UserRole } from '../types/auth.types';
import { AuthService } from './authService';
import { mockStore, StoredUser } from './mockDataStore';
import { calculateTotalExperienceYears, sortExperienciasDesc, sortPostitulosDesc } from '../utils/dateCalculator';
import { isProtectedUser } from '../utils/userSecurity';
import { validateRun, formatRunInput } from '../utils/runValidator';

export interface CreateAdminUserPayload {
  rut: string;
  nombres: string;
  apellido_paterno: string;
  apellido_materno?: string;
  email: string;
  rol?: UserRole;
}

export class AdminService {
  /**
   * Obtiene todas las filas de una tabla en Supabase paginando sobre el límite por defecto de 1000 registros
   */
  private static async fetchAllRows<T = any>(tableName: string, orderBy?: string): Promise<T[]> {
    const client = getSupabaseClient();
    if (!client) return [];

    const PAGE_SIZE = 1000;
    const allRows: T[] = [];
    let from = 0;

    while (true) {
      let query = client.from(tableName).select('*').range(from, from + PAGE_SIZE - 1);
      if (orderBy) {
        query = query.order(orderBy, { ascending: false });
      }
      const { data, error } = await query;
      if (error || !data || data.length === 0) {
        break;
      }
      allRows.push(...(data as T[]));
      if (data.length < PAGE_SIZE) {
        break;
      }
      from += PAGE_SIZE;
    }

    return allRows;
  }

  /**
   * Obtiene la lista completa de usuarios con su información curricular consolidada
   */
  static async getAllCandidates(): Promise<CompleteCandidateProfile[]> {
    const client = getSupabaseClient();

    if (isSupabaseConfigured && client) {
      try {
        const [users, allDatos, allPostitulos, allExp] = await Promise.all([
          this.fetchAllRows<any>('perfiles_usuarios', 'created_at'),
          this.fetchAllRows<DatosPersonales>('datos_personales'),
          this.fetchAllRows<Postitulo>('postitulos'),
          this.fetchAllRows<ExperienciaLaboral>('experiencia_laboral'),
        ]);

        if (users.length > 0) {
          const dpByUserId = new Map<string, DatosPersonales>();
          const dpByRut = new Map<string, DatosPersonales>();
          for (const d of allDatos) {
            if (d.user_id) dpByUserId.set(d.user_id, d);
            if (d.rut) dpByRut.set(d.rut.toUpperCase(), d);
          }

          const posByRut = new Map<string, Postitulo[]>();
          for (const p of allPostitulos) {
            const key = (p.rut || '').toUpperCase();
            if (!posByRut.has(key)) posByRut.set(key, []);
            posByRut.get(key)!.push(p);
          }

          const expByRut = new Map<string, ExperienciaLaboral[]>();
          for (const e of allExp) {
            const key = (e.rut || '').toUpperCase();
            if (!expByRut.has(key)) expByRut.set(key, []);
            expByRut.get(key)!.push(e);
          }

          const profiles: CompleteCandidateProfile[] = users.map(user => {
            const userRutUpper = (user.rut || '').toUpperCase();
            const dp = dpByUserId.get(user.id) || (userRutUpper ? dpByRut.get(userRutUpper) : null) || null;
            const effectiveRut = (dp?.rut || user.rut || '').toUpperCase();
            const postitulos = sortPostitulosDesc(
              effectiveRut ? posByRut.get(effectiveRut) || [] : []
            );
            const experiencias = sortExperienciasDesc(
              effectiveRut ? expByRut.get(effectiveRut) || [] : []
            );
            const totalExperienciaAnos = calculateTotalExperienceYears(experiencias);

            return {
              user_id: user.id,
              user_rut: user.rut || dp?.rut || '',
              username: user.username,
              user_email: user.email || dp?.email || '',
              rol: AuthService.normalizeRole(user.rol),
              datosPersonales: dp,
              postitulos,
              experiencias,
              totalExperienciaAnos,
            };
          });

          return profiles.sort((a, b) => {
            const expA = a.totalExperienciaAnos || 0;
            const expB = b.totalExperienciaAnos || 0;
            if (expB !== expA) return expB - expA;
            return (b.postitulos?.length || 0) - (a.postitulos?.length || 0);
          });
        }
      } catch (err) {
        console.warn('Fallback a almacenamiento local para admin:', err);
      }
    }

    // Fallback store
    const users = mockStore.getUsers();
    const datosList = mockStore.getDatosPersonales();
    const posList = mockStore.getPostitulos();
    const expList = mockStore.getExperiencias();

    return users
      .map(user => {
        const dp =
          datosList.find(d => d.user_id === user.id || (user.rut && d.rut === user.rut)) || null;
        const postitulos = sortPostitulosDesc(
          dp ? posList.filter(p => p.rut === dp.rut) : []
        );
        const experiencias = sortExperienciasDesc(
          dp ? expList.filter(e => e.rut === dp.rut) : []
        );
        const totalExperienciaAnos = calculateTotalExperienceYears(experiencias);

        return {
          user_id: user.id,
          user_rut: user.rut || dp?.rut || '',
          username: user.username,
          user_email: user.email,
          rol: AuthService.normalizeRole(user.rol),
          datosPersonales: dp,
          postitulos,
          experiencias,
          totalExperienciaAnos,
        };
      })
      .sort((a, b) => {
        const expA = a.totalExperienciaAnos || 0;
        const expB = b.totalExperienciaAnos || 0;
        if (expB !== expA) return expB - expA;
        return (b.postitulos?.length || 0) - (a.postitulos?.length || 0);
      });
  }

  /**
   * Obtiene la ficha completa de un candidato específico por user_id o rut
   */
  static async getCandidateDetail(userIdOrRut: string): Promise<CompleteCandidateProfile | null> {
    const all = await this.getAllCandidates();
    return (
      all.find(
        c => c.user_id === userIdOrRut || c.datosPersonales?.rut === userIdOrRut || c.user_rut === userIdOrRut
      ) || null
    );
  }

  /**
   * Crea un nuevo usuario y su ficha base de datos personales desde el panel de Administración.
   * La contraseña se genera automáticamente correspondiendo al correo electrónico en mayúsculas.
   */
  static async createCandidate(payload: CreateAdminUserPayload): Promise<CompleteCandidateProfile> {
    const cleanNombres = (payload.nombres || '').trim();
    const cleanApPaterno = (payload.apellido_paterno || '').trim();
    const cleanApMaterno = (payload.apellido_materno || '').trim();
    const cleanEmail = (payload.email || '').trim();
    const rawRut = (payload.rut || '').trim();

    if (!rawRut || !cleanNombres || !cleanApPaterno || !cleanEmail) {
      throw new Error('RUT, Nombres, Apellido Paterno y Correo Electrónico son obligatorios.');
    }

    const runCheck = validateRun(rawRut);
    const cleanRut = runCheck.isValid
      ? runCheck.cleanRun.toUpperCase()
      : formatRunInput(rawRut).toUpperCase();

    if (!runCheck.isValid || !cleanRut) {
      throw new Error(runCheck.error || 'El RUT ingresado no es válido (verifique el dígito verificador).');
    }

    if (!cleanEmail.includes('@') || cleanEmail.length < 5) {
      throw new Error('Por favor ingrese un Correo Electrónico válido.');
    }

    // La contraseña inicial corresponde automáticamente al correo electrónico en MAYÚSCULAS
    const generatedPassword = cleanEmail.toUpperCase();

    const client = getSupabaseClient();

    if (isSupabaseConfigured && client) {
      // 1. Verificar que el RUT no exista ya en perfiles_usuarios ni en datos_personales
      const { data: existingProfile } = await client
        .from('perfiles_usuarios')
        .select('id, rut')
        .ilike('rut', cleanRut)
        .maybeSingle();

      if (existingProfile) {
        throw new Error(`El RUT ${cleanRut} ya se encuentra registrado en el sistema.`);
      }

      const { data: existingDatos } = await client
        .from('datos_personales')
        .select('rut')
        .ilike('rut', cleanRut)
        .maybeSingle();

      if (existingDatos) {
        throw new Error(`El RUT ${cleanRut} ya registra una ficha en Datos Personales.`);
      }

      // 2. Insertar en perfiles_usuarios
      const targetRole = AuthService.normalizeRole(payload.rol || 'Usuario');
      const { data: insertedUser, error: userError } = await client
        .from('perfiles_usuarios')
        .insert({
          rut: cleanRut,
          username: 'candidato',
          email: generatedPassword,
          rol: targetRole,
          password: generatedPassword,
          acepta: false,
        })
        .select('*')
        .single();

      if (userError || !insertedUser) {
        throw new Error(userError?.message || 'Error al crear la cuenta en perfiles_usuarios.');
      }

      // 3. Insertar en datos_personales
      const { data: insertedDatos, error: datosError } = await client
        .from('datos_personales')
        .insert({
          rut: cleanRut,
          user_id: insertedUser.id,
          nombres: cleanNombres,
          apellido_paterno: cleanApPaterno,
          apellido_materno: cleanApMaterno,
          email: cleanEmail,
          email_2: cleanEmail,
          password: generatedPassword,
          nacionalidad: 'Chilena',
          pais: 'Chile',
          region: 'La Araucanía',
          comuna: '',
          ciudad: '',
        })
        .select('*')
        .single();

      if (datosError || !insertedDatos) {
        // Revertir inserción en perfiles_usuarios si falló datos_personales
        await client.from('perfiles_usuarios').delete().eq('id', insertedUser.id);
        throw new Error(datosError?.message || 'Error al crear la ficha en datos_personales.');
      }

      const createdProfile: CompleteCandidateProfile = {
        user_id: insertedUser.id,
        user_rut: cleanRut,
        username: insertedUser.username || 'candidato',
        user_email: cleanEmail,
        rol: targetRole,
        datosPersonales: insertedDatos as DatosPersonales,
        postitulos: [],
        experiencias: [],
        totalExperienciaAnos: 0,
      };

      return createdProfile;
    }

    // Fallback en almacenamiento local
    const users = mockStore.getUsers();
    const datosList = mockStore.getDatosPersonales();

    if (
      users.some(u => (u.rut || '').toUpperCase() === cleanRut) ||
      datosList.some(d => (d.rut || '').toUpperCase() === cleanRut)
    ) {
      throw new Error(`El RUT ${cleanRut} ya se encuentra registrado.`);
    }

    const newUserId = 'usr_' + Date.now();
    const targetRole = AuthService.normalizeRole(payload.rol || 'Usuario');
    const newLocalUser: StoredUser = {
      id: newUserId,
      rut: cleanRut,
      username: 'candidato',
      email: generatedPassword,
      rol: targetRole,
      passwordHash: generatedPassword,
      acepta: false,
      created_at: new Date().toISOString(),
    };
    mockStore.saveUsers([newLocalUser, ...users]);

    const newLocalDatos: DatosPersonales = {
      rut: cleanRut,
      user_id: newUserId,
      nombres: cleanNombres,
      apellido_paterno: cleanApPaterno,
      apellido_materno: cleanApMaterno,
      email: cleanEmail,
      email_2: cleanEmail,
      password: generatedPassword,
      nacionalidad: 'Chilena',
      pais: 'Chile',
      region: 'La Araucanía',
      comuna: '',
      ciudad: '',
    };
    mockStore.saveDatosPersonales([newLocalDatos, ...datosList]);

    return {
      user_id: newUserId,
      user_rut: cleanRut,
      username: 'candidato',
      user_email: cleanEmail,
      rol: targetRole,
      datosPersonales: newLocalDatos,
      postitulos: [],
      experiencias: [],
      totalExperienciaAnos: 0,
    };
  }

  /**
   * Actualiza el rol de un usuario en perfiles_usuarios y en el almacenamiento local
   * Restricción: El usuario protegido 'blanger' no puede ser modificado.
   */
  static async updateUserRole(userId: string, newRole: UserRole): Promise<void> {
    if (!userId) {
      throw new Error('ID de usuario requerido');
    }

    const normalizedRole = AuthService.normalizeRole(newRole);
    const client = getSupabaseClient();

    if (isSupabaseConfigured && client) {
      try {
        const { error } = await client
          .from('perfiles_usuarios')
          .update({ rol: normalizedRole })
          .eq('id', userId);

        if (error) {
          console.error('Error al actualizar rol en Supabase:', error);
          throw new Error(error.message || 'Error al actualizar rol en la base de datos');
        }
      } catch (err: any) {
        console.warn('Fallo actualizando rol en Supabase:', err);
        throw err;
      }
    }

    // Actualizar almacenamiento local
    const users = mockStore.getUsers();
    const updatedUsers = users.map(u => {
      if (u.id === userId) {
        return { ...u, rol: normalizedRole };
      }
      return u;
    });
    mockStore.saveUsers(updatedUsers);

    // Si el usuario actualizado es el de la sesión actual, refrescarlo
    const session = mockStore.getCurrentSessionUser();
    if (session && session.id === userId) {
      mockStore.setCurrentSessionUser({ ...session, rol: normalizedRole });
    }
  }

  /**
   * Elimina un usuario/candidato y toda su información curricular asociada
   * Restricción: El usuario 'blanger' nunca puede ser eliminado.
   */
  static async deleteCandidate(candidate: CompleteCandidateProfile): Promise<boolean> {
    if (!candidate) {
      throw new Error("No se proporcionó un candidato válido para eliminar.");
    }

    if (isProtectedUser(candidate)) {
      throw new Error("El usuario 'blanger' está protegido por el sistema y no puede ser eliminado.");
    }

    const client = getSupabaseClient();
    const rut = candidate.datosPersonales?.rut || candidate.user_rut;
    const userId = candidate.user_id;

    if (isSupabaseConfigured && client) {
      try {
        // 1. Limpieza de postítulos y experiencias por RUT si existen
        if (rut) {
          await client.from('postitulos').delete().eq('rut', rut);
          await client.from('experiencia_laboral').delete().eq('rut', rut);
          await client.from('datos_personales').delete().eq('rut', rut);
        }

        // 2. Limpieza de datos personales por user_id
        if (userId) {
          await client.from('datos_personales').delete().eq('user_id', userId);
          const { error: userDeleteError } = await client
            .from('perfiles_usuarios')
            .delete()
            .eq('id', userId);

          if (userDeleteError) {
            console.error('Error al eliminar perfil de usuario en Supabase:', userDeleteError);
            throw new Error(userDeleteError.message || 'Error al eliminar usuario en base de datos');
          }
        }
      } catch (err: any) {
        console.warn('Advertencia en eliminación Supabase:', err);
        if (err.message && err.message.includes('protegido')) {
          throw err;
        }
      }
    }

    // 3. Actualizar almacenamiento local / fallback
    const currentUsers = mockStore.getUsers();
    mockStore.saveUsers(
      currentUsers.filter(u => u.id !== userId)
    );

    if (rut) {
      mockStore.saveDatosPersonales(
        mockStore.getDatosPersonales().filter(d => d.user_id !== userId && d.rut !== rut)
      );
      mockStore.savePostitulos(mockStore.getPostitulos().filter(p => p.rut !== rut));
      mockStore.saveExperiencias(mockStore.getExperiencias().filter(e => e.rut !== rut));
    } else if (userId) {
      mockStore.saveDatosPersonales(
        mockStore.getDatosPersonales().filter(d => d.user_id !== userId)
      );
    }

    return true;
  }
}

export { isProtectedUser } from '../utils/userSecurity';
export type { ProtectedUserCheckInput } from '../utils/userSecurity';
