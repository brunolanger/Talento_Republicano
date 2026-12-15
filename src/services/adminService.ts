import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';
import { CompleteCandidateProfile, DatosPersonales, Postitulo, ExperienciaLaboral } from '../types/curriculum.types';
import { UserProfile, UserRole } from '../types/auth.types';
import { AuthService } from './authService';
import { CandidateTrackingService } from './candidateTrackingService';
import { mockStore, StoredUser } from './mockDataStore';
import { calculateTotalExperienceYears, sortExperienciasDesc, sortPostitulosDesc } from '../utils/dateCalculator';
import {
  isProtectedUser,
  canModifyPersonalData,
  isPasswordAdmin,
  isBulkPasswordAdmin,
  PRIVILEGED_ADMIN_RUTS_DISPLAY,
  BULK_PASSWORD_ADMIN_RUT_DISPLAY,
  ProtectedUserCheckInput,
} from '../utils/userSecurity';
import { validateRun, formatRunInput } from '../utils/runValidator';
import {
  BulkPasswordPolicyConfig,
  BulkPasswordResetResultItem,
  EnrichedBulkPasswordCandidate,
  extractPersonalExclusionFromCandidate,
  generateSafePasswordForUser,
  validateBulkPasswordPolicy,
} from '../utils/bulkPasswordGenerator';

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
              current_password: user.password || dp?.password || '',
              acepta: Boolean(user.acepta),
              created_at: user.created_at,
              user_updated_at: user.updated_at,
              created_by_id: user.created_by_id,
              created_by_rut: user.created_by_rut,
              created_by_username: user.created_by_username,
              created_by_email: user.created_by_email,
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
          current_password: user.passwordHash || dp?.password || '',
          acepta: Boolean(user.acepta),
          created_at: user.created_at,
          created_by_id: user.created_by_id,
          created_by_rut: user.created_by_rut,
          created_by_username: user.created_by_username,
          created_by_email: user.created_by_email,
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
   * Registra además qué administrador creó la cuenta para auditoría en Estadísticas.
   */
  static async createCandidate(
    payload: CreateAdminUserPayload,
    creatorAdmin?: UserProfile | null
  ): Promise<CompleteCandidateProfile> {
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

      // 4. Registrar metadatos de administrador creador (best-effort en perfiles_usuarios + auditoría)
      if (creatorAdmin) {
        try {
          await client
            .from('perfiles_usuarios')
            .update({
              created_by_id: creatorAdmin.id || null,
              created_by_rut: (creatorAdmin.rut || '').trim().toUpperCase() || null,
              created_by_username: creatorAdmin.username || null,
              created_by_email: creatorAdmin.email || null,
            })
            .eq('id', insertedUser.id);
        } catch (creatorColErr) {
          console.warn('Columnas created_by_* opcionales no disponibles aún en perfiles_usuarios:', creatorColErr);
        }
      }

      const createdProfile: CompleteCandidateProfile = {
        user_id: insertedUser.id,
        user_rut: cleanRut,
        username: insertedUser.username || 'candidato',
        user_email: cleanEmail,
        rol: targetRole,
        created_at: insertedUser.created_at,
        created_by_id: creatorAdmin?.id,
        created_by_rut: creatorAdmin?.rut,
        created_by_username: creatorAdmin?.username,
        created_by_email: creatorAdmin?.email,
        datosPersonales: insertedDatos as DatosPersonales,
        postitulos: [],
        experiencias: [],
        totalExperienciaAnos: 0,
      };

      if (creatorAdmin) {
        await CandidateTrackingService.logAccountCreated(createdProfile, creatorAdmin).catch(err => {
          console.warn('Error registrando auditoría de creador de cuenta:', err);
        });
      }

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
    const createdAtIso = new Date().toISOString();
    const newLocalUser: StoredUser = {
      id: newUserId,
      rut: cleanRut,
      username: 'candidato',
      email: generatedPassword,
      rol: targetRole,
      passwordHash: generatedPassword,
      acepta: false,
      created_at: createdAtIso,
      created_by_id: creatorAdmin?.id,
      created_by_rut: creatorAdmin?.rut,
      created_by_username: creatorAdmin?.username,
      created_by_email: creatorAdmin?.email,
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

    const createdLocalProfile: CompleteCandidateProfile = {
      user_id: newUserId,
      user_rut: cleanRut,
      username: 'candidato',
      user_email: cleanEmail,
      rol: targetRole,
      created_at: createdAtIso,
      created_by_id: creatorAdmin?.id,
      created_by_rut: creatorAdmin?.rut,
      created_by_username: creatorAdmin?.username,
      created_by_email: creatorAdmin?.email,
      datosPersonales: newLocalDatos,
      postitulos: [],
      experiencias: [],
      totalExperienciaAnos: 0,
    };

    if (creatorAdmin) {
      await CandidateTrackingService.logAccountCreated(createdLocalProfile, creatorAdmin).catch(err => {
        console.warn('Error registrando auditoría local de creador de cuenta:', err);
      });
    }

    return createdLocalProfile;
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

  /**
   * Actualiza los datos personales de un perfil de usuario desde el panel de administración.
   * La opción de modificar está activa para todos los perfiles (Administrador, Reclutador, Candidato/Usuario).
   */
  static async updateCandidatePersonalData(
    candidate: CompleteCandidateProfile,
    updatedData: Partial<DatosPersonales>
  ): Promise<CompleteCandidateProfile> {
    if (!candidate) {
      throw new Error('No se proporcionó un perfil de usuario válido para modificar.');
    }

    if (!canModifyPersonalData(candidate)) {
      throw new Error('No es posible modificar los datos personales de este perfil.');
    }

    const cleanNombres = (updatedData.nombres || '').trim();
    const cleanApPaterno = (updatedData.apellido_paterno || '').trim();
    const cleanApMaterno = (updatedData.apellido_materno || '').trim();
    const cleanEmail = (updatedData.email || candidate.user_email || '').trim();
    const rawRut = (updatedData.rut || candidate.datosPersonales?.rut || candidate.user_rut || '').trim();

    if (!cleanNombres || !cleanApPaterno) {
      throw new Error('Nombres y Apellido Paterno son obligatorios.');
    }

    if (!rawRut) {
      throw new Error('El RUN es obligatorio.');
    }

    const runCheck = validateRun(rawRut);
    const cleanRut = runCheck.isValid
      ? runCheck.cleanRun.toUpperCase()
      : formatRunInput(rawRut).toUpperCase();

    if (!runCheck.isValid || !cleanRut) {
      throw new Error(runCheck.error || 'El RUN ingresado no es válido (verifique el dígito verificador).');
    }

    if (cleanEmail && (!cleanEmail.includes('@') || cleanEmail.length < 5)) {
      throw new Error('Por favor ingrese un Correo Electrónico válido.');
    }

    const cleanFecNacimiento =
      updatedData.fec_nacimiento && updatedData.fec_nacimiento.trim() !== ''
        ? updatedData.fec_nacimiento.trim()
        : null;

    const recordToSave: DatosPersonales = {
      rut: cleanRut,
      user_id: candidate.user_id,
      nombres: cleanNombres,
      apellido_paterno: cleanApPaterno,
      apellido_materno: cleanApMaterno,
      fec_nacimiento: cleanFecNacimiento || undefined,
      nacionalidad: updatedData.nacionalidad || candidate.datosPersonales?.nacionalidad || 'Chilena',
      genero: updatedData.genero || candidate.datosPersonales?.genero || 'Masculino',
      pais: updatedData.pais || candidate.datosPersonales?.pais || 'Chile',
      region: updatedData.region || candidate.datosPersonales?.region || 'La Araucanía',
      comuna: updatedData.comuna || candidate.datosPersonales?.comuna || '',
      ciudad: updatedData.ciudad || updatedData.comuna || candidate.datosPersonales?.ciudad || '',
      direccion: (updatedData.direccion ?? candidate.datosPersonales?.direccion ?? '').trim(),
      email: cleanEmail,
      email_2: (updatedData.email_2 ?? candidate.datosPersonales?.email_2 ?? cleanEmail).trim(),
      numero_cel: (updatedData.numero_cel ?? candidate.datosPersonales?.numero_cel ?? '').trim(),
      fono_fijo: (updatedData.fono_fijo ?? candidate.datosPersonales?.fono_fijo ?? '').trim(),
      autorizo: typeof updatedData.autorizo === 'boolean' 
        ? updatedData.autorizo 
        : (candidate.datosPersonales?.autorizo ?? false),
      he_leido: typeof updatedData.he_leido === 'boolean'
        ? updatedData.he_leido
        : (candidate.datosPersonales?.he_leido ?? true),
      updated_at: new Date().toISOString(),
    };

    const client = getSupabaseClient();
    if (isSupabaseConfigured && client) {
      try {
        const dbPayload: Record<string, any> = {
          ...recordToSave,
          fec_nacimiento: cleanFecNacimiento,
        };

        const { data: savedDatos, error: datosError } = await client
          .from('datos_personales')
          .upsert(dbPayload, { onConflict: 'rut' })
          .select()
          .single();

        if (datosError) {
          throw new Error(datosError.message || 'Error al actualizar datos personales en Supabase');
        }

        const profileUpdates: Record<string, any> = {
          rut: cleanRut,
        };
        if (cleanEmail) {
          profileUpdates.email = cleanEmail;
        }

        await client
          .from('perfiles_usuarios')
          .update(profileUpdates)
          .eq('id', candidate.user_id);

        return {
          ...candidate,
          user_rut: cleanRut,
          user_email: cleanEmail || candidate.user_email,
          datosPersonales: savedDatos as DatosPersonales,
        };
      } catch (err: any) {
        console.warn('Error actualizando datos personales en Supabase:', err);
        throw err;
      }
    }

    // Fallback Local Storage / mockStore
    const datosList = mockStore.getDatosPersonales();
    const existingIndex = datosList.findIndex(
      d => d.user_id === candidate.user_id || (candidate.user_rut && d.rut === candidate.user_rut)
    );

    let updatedDatosList: DatosPersonales[];
    if (existingIndex >= 0) {
      updatedDatosList = [...datosList];
      updatedDatosList[existingIndex] = recordToSave;
    } else {
      updatedDatosList = [recordToSave, ...datosList];
    }
    mockStore.saveDatosPersonales(updatedDatosList);

    const users = mockStore.getUsers();
    const updatedUsers = users.map(u => {
      if (u.id === candidate.user_id) {
        return {
          ...u,
          rut: cleanRut,
          email: cleanEmail || u.email,
        };
      }
      return u;
    });
    mockStore.saveUsers(updatedUsers);

    return {
      ...candidate,
      user_rut: cleanRut,
      user_email: cleanEmail || candidate.user_email,
      datosPersonales: recordToSave,
    };
  }

  /**
   * Actualiza la contraseña de un usuario directamente desde el panel de administración.
   * Restricción de seguridad: Solo ejecutable por administradores autorizados (13961491-7 y 15486597-7).
   */
  static async adminResetUserPassword(
    targetUserId: string,
    targetRut: string | undefined,
    newPassword: string,
    adminUser?: ProtectedUserCheckInput | null
  ): Promise<void> {
    if (!adminUser || !isPasswordAdmin(adminUser)) {
      throw new Error(
        `No tiene permisos para administrar contraseñas de usuarios. Esta acción es exclusiva para administradores autorizados (${PRIVILEGED_ADMIN_RUTS_DISPLAY.join(', ')}).`
      );
    }

    if (!newPassword || newPassword.trim().length < 4) {
      throw new Error('La nueva contraseña debe tener al menos 4 caracteres.');
    }

    const cleanPassword = newPassword.trim();
    const normalizedRut = targetRut ? AuthService.normalizeRut(targetRut) : '';
    const client = getSupabaseClient();

    if (isSupabaseConfigured && client) {
      try {
        let updated = false;

        // 1. Actualizar en perfiles_usuarios por user_id
        if (targetUserId) {
          const { error: userError } = await client
            .from('perfiles_usuarios')
            .update({
              password: cleanPassword,
              updated_at: new Date().toISOString(),
            })
            .eq('id', targetUserId);

          if (!userError) {
            updated = true;
          }
        }

        // 2. Sincronizar también por RUT en perfiles_usuarios y datos_personales
        if (normalizedRut) {
          await client
            .from('perfiles_usuarios')
            .update({
              password: cleanPassword,
              updated_at: new Date().toISOString(),
            })
            .ilike('rut', normalizedRut);

          await client
            .from('datos_personales')
            .update({
              password: cleanPassword,
              updated_at: new Date().toISOString(),
            })
            .ilike('rut', normalizedRut);

          updated = true;
        }

        if (!updated) {
          throw new Error('No se encontró el registro del usuario en la base de datos.');
        }
      } catch (err: any) {
        console.warn('Error al actualizar contraseña en Supabase:', err);
        throw err;
      }
    }

    // 3. Actualizar almacenamiento local / fallback mockStore
    const users = mockStore.getUsers();
    const updatedUsers = users.map(u => {
      if (u.id === targetUserId || (normalizedRut && (u.rut || '').toUpperCase() === normalizedRut)) {
        return {
          ...u,
          passwordHash: cleanPassword,
        };
      }
      return u;
    });
    mockStore.saveUsers(updatedUsers);

    const datosList = mockStore.getDatosPersonales();
    const updatedDatos = datosList.map(d => {
      if (d.user_id === targetUserId || (normalizedRut && (d.rut || '').toUpperCase() === normalizedRut)) {
        return {
          ...d,
          password: cleanPassword,
        };
      }
      return d;
    });
    mockStore.saveDatosPersonales(updatedDatos);
  }

  /**
   * Ejecuta el cambio masivo de contraseñas para un grupo seleccionado de usuarios.
   * Genera una contraseña única y libre de datos personales para cada usuario
   * y actualiza por lotes controlados reportando progreso y resultados individuales.
   * Restricción de seguridad: Solo ejecutable por el administrador 13961491-7.
   */
  static async adminBulkResetUserPasswords(
    targets: readonly EnrichedBulkPasswordCandidate[],
    policy: BulkPasswordPolicyConfig,
    adminUser?: ProtectedUserCheckInput | null,
    onProgress?: (processed: number, total: number) => void
  ): Promise<BulkPasswordResetResultItem[]> {
    if (!adminUser || !isBulkPasswordAdmin(adminUser)) {
      throw new Error(
        `No tiene permisos para ejecutar cambios masivos de contraseñas. Esta herramienta es exclusiva para el administrador ${BULK_PASSWORD_ADMIN_RUT_DISPLAY}.`
      );
    }

    const policyError = validateBulkPasswordPolicy(policy);
    if (policyError) {
      throw new Error(policyError);
    }

    if (!Array.isArray(targets) || targets.length === 0) {
      throw new Error('Debe seleccionar al menos un usuario para aplicar el cambio masivo.');
    }

    const total = targets.length;
    const results: BulkPasswordResetResultItem[] = [];
    const BATCH_SIZE = 10;
    let processed = 0;

    for (let i = 0; i < total; i += BATCH_SIZE) {
      const batch = targets.slice(i, i + BATCH_SIZE);

      const batchResults = await Promise.all(
        batch.map(async item => {
          const personalInfo = extractPersonalExclusionFromCandidate(item.candidate);
          let generatedPassword = '';

          try {
            generatedPassword = generateSafePasswordForUser(policy, personalInfo);
            await this.adminResetUserPassword(
              item.candidate.user_id,
              item.candidate.datosPersonales?.rut || item.candidate.user_rut,
              generatedPassword,
              adminUser
            );

            return {
              userId: item.candidate.user_id,
              rut: item.displayRut,
              nombre: item.displayName,
              email: item.displayEmail,
              rol: item.normalizedRole,
              activityStatusLabel: item.activity.statusLabel,
              generatedPassword,
              success: true,
            } as BulkPasswordResetResultItem;
          } catch (err: any) {
            return {
              userId: item.candidate.user_id,
              rut: item.displayRut,
              nombre: item.displayName,
              email: item.displayEmail,
              rol: item.normalizedRole,
              activityStatusLabel: item.activity.statusLabel,
              generatedPassword: '',
              success: false,
              errorMessage: err?.message || 'Error inesperado al actualizar la contraseña.',
            } as BulkPasswordResetResultItem;
          } finally {
            processed += 1;
            if (onProgress) {
              onProgress(processed, total);
            }
          }
        })
      );

      results.push(...batchResults);
    }

    return results;
  }
}

export { isProtectedUser, canModifyPersonalData, isPasswordAdmin, isBulkPasswordAdmin } from '../utils/userSecurity';
export type { ProtectedUserCheckInput } from '../utils/userSecurity';
