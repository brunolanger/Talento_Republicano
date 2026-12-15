import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';
import { UserProfile, UserRole, LoginCredentials, RegisterCredentials, ChangePasswordPayload } from '../types/auth.types';
import { mockStore, StoredUser } from './mockDataStore';
import { CandidateTrackingService } from './candidateTrackingService';
import { formatRunInput, validateRun } from '../utils/runValidator';
import { normalizeRole } from '../utils/roleUtils';
import { isProtectedUser, isPopMailAdmin } from '../utils/userSecurity';
import { PopMailService } from './popMailService';

export class AuthService {
  /**
   * Normaliza un RUT de entrada al formato estándar sin puntos y con guion (XXXXXXXX-X)
   */
  static normalizeRut(rawRut: string): string {
    return formatRunInput(rawRut.trim()).toUpperCase();
  }

  /**
   * Normaliza el rol proveniente de la base de datos ('usuario' / 'Usuario' -> 'Usuario')
   */
  static normalizeRole(rawRol?: string | null): UserRole {
    return normalizeRole(rawRol);
  }

  /**
   * Inicia sesión exclusivamente validando RUT y Contraseña contra la tabla perfiles_usuarios
   */
  static async login(credentials: LoginCredentials): Promise<UserProfile> {
    const { rut, password } = credentials;

    if (!rut || !rut.trim() || !password) {
      throw new Error('Debe ingresar su RUT y contraseña');
    }

    const normalizedRut = this.normalizeRut(rut);
    if (!normalizedRut || normalizedRut.length < 3) {
      throw new Error('Ingrese un RUT válido (ej: 12345678-9)');
    }

    const client = getSupabaseClient();

    // 1. Validar directamente contra la tabla public.perfiles_usuarios en Supabase
    if (isSupabaseConfigured && client) {
      let profile: any = null;
      let queryFailed = false;

      try {
        const { data, error } = await client
          .from('perfiles_usuarios')
          .select('id, rut, username, email, rol, password, acepta, created_at, updated_at')
          .ilike('rut', normalizedRut)
          .maybeSingle();

        if (error) {
          console.warn('Error consultando perfiles_usuarios en Supabase:', error.message);
          queryFailed = true;
        } else {
          profile = data;
        }
      } catch (err) {
        console.warn('Fallo de red consultando Supabase perfiles_usuarios:', err);
        queryFailed = true;
      }

      if (!queryFailed) {
        if (!profile) {
          throw new Error('RUT o contraseña incorrectos');
        }

        const storedPassword = (profile.password ?? 'nuevo123').trim();
        const inputPassword = password.trim();
        const isPasswordValid =
          storedPassword === password ||
          storedPassword === inputPassword ||
          (storedPassword.length > 0 && storedPassword.toUpperCase() === inputPassword.toUpperCase());

        if (!isPasswordValid) {
          throw new Error('RUT o contraseña incorrectos');
        }

        const sessionProfile: UserProfile = {
          id: profile.id,
          rut: profile.rut || normalizedRut,
          username: profile.username,
          email: profile.email || '',
          rol: this.normalizeRole(profile.rol),
          acepta: Boolean(profile.acepta),
          created_at: profile.created_at,
          updated_at: profile.updated_at,
        };

        mockStore.setCurrentSessionUser(sessionProfile);
        if (isPopMailAdmin(sessionProfile)) {
          PopMailService.authenticate(sessionProfile.rut || normalizedRut, password).catch(() => {
            // Si el entorno local no ejecuta PHP, el panel solicitará verificación al abrirse en producción
          });
        }
        CandidateTrackingService.logUserLogin(sessionProfile).catch(err => {
          console.warn('Error al registrar ingreso de usuario a la plataforma:', err);
        });
        return sessionProfile;
      }
    }

    // 2. Fallback local (solo si Supabase no está configurado o hubo caída de red)
    const users = mockStore.getUsers();
    const matchedUser = users.find(
      u => (u.rut || '').toUpperCase() === normalizedRut
    );

    if (!matchedUser || matchedUser.passwordHash !== password) {
      throw new Error('RUT o contraseña incorrectos');
    }

    const sessionProfile: UserProfile = {
      id: matchedUser.id,
      rut: matchedUser.rut || normalizedRut,
      username: matchedUser.username,
      email: matchedUser.email,
      rol: this.normalizeRole(matchedUser.rol),
      acepta: Boolean(matchedUser.acepta),
      created_at: matchedUser.created_at,
    };

    mockStore.setCurrentSessionUser(sessionProfile);
    CandidateTrackingService.logUserLogin(sessionProfile).catch(err => {
      console.warn('Error al registrar ingreso de usuario a la plataforma:', err);
    });
    return sessionProfile;
  }

  /**
   * Registro público de un nuevo candidato en perfiles_usuarios
   */
  static async register(credentials: RegisterCredentials): Promise<UserProfile> {
    const { rut, username, email, password } = credentials;

    if (!rut || !username || !email || !password) {
      throw new Error('Todos los campos son obligatorios');
    }

    const runCheck = validateRun(rut);
    if (!runCheck.isValid) {
      throw new Error(runCheck.error || 'El RUT ingresado no es válido');
    }

    const normalizedRut = runCheck.cleanRun;

    if (username.trim().length < 3) {
      throw new Error('El nombre de usuario debe tener al menos 3 caracteres');
    }

    if (!email.includes('@')) {
      throw new Error('Ingrese un correo electrónico válido');
    }

    if (password.length < 6) {
      throw new Error('La contraseña debe tener al menos 6 caracteres');
    }

    const client = getSupabaseClient();

    if (isSupabaseConfigured && client) {
      try {
        // Verificar unicidad de RUT en perfiles_usuarios
        const { data: existingRut } = await client
          .from('perfiles_usuarios')
          .select('id')
          .ilike('rut', normalizedRut)
          .maybeSingle();

        if (existingRut) {
          throw new Error('El RUT ingresado ya se encuentra registrado');
        }

        const { data: insertedProfile, error: insertError } = await client
          .from('perfiles_usuarios')
          .insert({
            rut: normalizedRut,
            username: username.trim(),
            email: email.trim(),
            rol: 'usuario',
            password,
            acepta: false,
          })
          .select('id, rut, username, email, rol, acepta, created_at, updated_at')
          .single();

        if (insertError || !insertedProfile) {
          throw new Error(insertError?.message || 'Error al registrar usuario en perfiles_usuarios');
        }

        const newProfile: UserProfile = {
          id: insertedProfile.id,
          rut: insertedProfile.rut,
          username: insertedProfile.username,
          email: insertedProfile.email || email.trim(),
          rol: this.normalizeRole(insertedProfile.rol),
          acepta: Boolean(insertedProfile.acepta),
          created_at: insertedProfile.created_at,
          updated_at: insertedProfile.updated_at,
        };

        mockStore.setCurrentSessionUser(newProfile);
        CandidateTrackingService.logUserLogin(newProfile).catch(err => {
          console.warn('Error al registrar primer ingreso tras registro:', err);
        });
        return newProfile;
      } catch (err: any) {
        if (err.message && !err.message.includes('fetch')) {
          throw err;
        }
        console.warn('Fallo registro en Supabase, usando persistencia local...', err);
      }
    }

    // Registro en fallback local
    const users = mockStore.getUsers();
    const existing = users.find(
      u => (u.rut || '').toUpperCase() === normalizedRut
    );

    if (existing) {
      throw new Error('El RUT ingresado ya se encuentra registrado');
    }

    const newLocalUser: StoredUser = {
      id: 'usr_' + Date.now(),
      rut: normalizedRut,
      username: username.trim(),
      email: email.trim(),
      rol: 'Usuario',
      passwordHash: password,
      created_at: new Date().toISOString(),
    };

    mockStore.saveUsers([...users, newLocalUser]);
    const sessionProfile: UserProfile = {
      id: newLocalUser.id,
      rut: newLocalUser.rut,
      username: newLocalUser.username,
      email: newLocalUser.email,
      rol: newLocalUser.rol,
      created_at: newLocalUser.created_at,
    };

    mockStore.setCurrentSessionUser(sessionProfile);
    CandidateTrackingService.logUserLogin(sessionProfile).catch(err => {
      console.warn('Error al registrar primer ingreso tras registro:', err);
    });
    return sessionProfile;
  }

  /**
   * Cierre de sesión
   */
  static async logout(): Promise<void> {
    const client = getSupabaseClient();
    if (client) {
      try {
        await client.auth.signOut();
      } catch (err) {
        console.warn('Error al desloguear de Supabase:', err);
      }
    }
    mockStore.setCurrentSessionUser(null);
    await PopMailService.logout();
  }

  /**
   * Obtiene la sesión activa actual sincronizada con perfiles_usuarios
   */
  static async getCurrentUser(): Promise<UserProfile | null> {
    const cachedSession = mockStore.getCurrentSessionUser();
    const client = getSupabaseClient();

    if (cachedSession && isSupabaseConfigured && client) {
      try {
        const { data: profile } = await client
          .from('perfiles_usuarios')
          .select('id, rut, username, email, rol, acepta, created_at, updated_at')
          .eq('id', cachedSession.id)
          .maybeSingle();

        if (profile) {
          const refreshed: UserProfile = {
            id: profile.id,
            rut: profile.rut || cachedSession.rut,
            username: profile.username,
            email: profile.email || cachedSession.email || '',
            rol: this.normalizeRole(profile.rol),
            acepta: Boolean(profile.acepta),
            created_at: profile.created_at,
            updated_at: profile.updated_at,
          };
          mockStore.setCurrentSessionUser(refreshed);
          return refreshed;
        }
      } catch (err) {
        console.warn('Error refrescando sesión desde perfiles_usuarios:', err);
      }
    }

    return cachedSession;
  }

  /**
   * Actualiza el estado de aceptación o rechazo de Términos y Condiciones en perfiles_usuarios.acepta.
   * Si el usuario rechaza/revoca los términos previamente aprobados (accepted = false),
   * también revoca la autorización de búsquedas en datos_personales para proteger su privacidad.
   */
  static async updateTermsAcceptance(
    userId: string,
    rut: string | undefined,
    accepted: boolean
  ): Promise<void> {
    const normalizedRut = rut ? this.normalizeRut(rut) : '';
    const nowIso = new Date().toISOString();
    const client = getSupabaseClient();

    if (isSupabaseConfigured && client) {
      let updated = false;

      if (userId) {
        const { data, error } = await client
          .from('perfiles_usuarios')
          .update({
            acepta: accepted,
            updated_at: nowIso,
          })
          .eq('id', userId)
          .select('id, acepta')
          .maybeSingle();

        if (!error && data) {
          updated = true;
        }
      }

      if (!updated && normalizedRut) {
        const { error } = await client
          .from('perfiles_usuarios')
          .update({
            acepta: accepted,
            updated_at: nowIso,
          })
          .ilike('rut', normalizedRut);

        if (error) {
          throw new Error(
            error.message ||
              (accepted
                ? 'No se pudo guardar la aceptación de términos en la base de datos'
                : 'No se pudo registrar el rechazo de términos en la base de datos')
          );
        }
      }

      // Al rechazar/revocar términos, retirar automáticamente de búsquedas de reclutamiento
      if (!accepted) {
        if (userId) {
          await client
            .from('datos_personales')
            .update({
              autorizo: false,
              he_leido: false,
              updated_at: nowIso,
            })
            .eq('user_id', userId);
        }
        if (normalizedRut) {
          await client
            .from('datos_personales')
            .update({
              autorizo: false,
              he_leido: false,
              updated_at: nowIso,
            })
            .ilike('rut', normalizedRut);
        }
      }
    }

    // Sincronizar sesión y almacenamiento local
    const cachedSession = mockStore.getCurrentSessionUser();
    if (
      cachedSession &&
      (cachedSession.id === userId ||
        (normalizedRut && (cachedSession.rut || '').toUpperCase() === normalizedRut))
    ) {
      mockStore.setCurrentSessionUser({
        ...cachedSession,
        acepta: accepted,
      });
    }

    const localUsers = mockStore.getUsers();
    const updatedLocalUsers = localUsers.map(u => {
      if (u.id === userId || (normalizedRut && (u.rut || '').toUpperCase() === normalizedRut)) {
        return { ...u, acepta: accepted };
      }
      return u;
    });
    mockStore.saveUsers(updatedLocalUsers);

    if (!accepted) {
      const localDatos = mockStore.getDatosPersonales();
      const updatedLocalDatos = localDatos.map(d => {
        if (d.user_id === userId || (normalizedRut && (d.rut || '').toUpperCase() === normalizedRut)) {
          return { ...d, autorizo: false, he_leido: false, updated_at: nowIso };
        }
        return d;
      });
      mockStore.saveDatosPersonales(updatedLocalDatos);
    }
  }

  /**
   * Registra la aceptación expresa de Términos y Condiciones en perfiles_usuarios (acepta = true)
   */
  static async acceptTerms(userId: string, rut?: string): Promise<void> {
    await this.updateTermsAcceptance(userId, rut, true);
  }

  /**
   * Registra el rechazo/revocación de Términos y Condiciones previamente aprobados (acepta = false)
   */
  static async rejectTerms(userId: string, rut?: string): Promise<void> {
    await this.updateTermsAcceptance(userId, rut, false);
  }

  /**
   * Cambia la contraseña del usuario autenticado y la reemplaza efectivamente en la base de datos (perfiles_usuarios y datos_personales)
   */
  static async changePassword(
    userId: string,
    rut: string | undefined,
    payload: ChangePasswordPayload
  ): Promise<void> {
    const { currentPassword, newPassword, confirmPassword } = payload;

    if (!currentPassword || !newPassword || !confirmPassword) {
      throw new Error('Todos los campos son obligatorios');
    }

    const cleanNewPassword = newPassword.trim();
    const cleanConfirmPassword = confirmPassword.trim();

    if (cleanNewPassword !== cleanConfirmPassword) {
      throw new Error('La nueva contraseña y su confirmación no coinciden');
    }

    if (cleanNewPassword.length < 4) {
      throw new Error('La nueva contraseña debe tener al menos 4 caracteres');
    }

    const normalizedRut = rut ? this.normalizeRut(rut) : '';
    const client = getSupabaseClient();

    if (isSupabaseConfigured && client) {
      let profile: any = null;

      if (userId) {
        const { data } = await client
          .from('perfiles_usuarios')
          .select('id, rut, password')
          .eq('id', userId)
          .maybeSingle();
        profile = data;
      }

      if (!profile && normalizedRut) {
        const { data } = await client
          .from('perfiles_usuarios')
          .select('id, rut, password')
          .ilike('rut', normalizedRut)
          .maybeSingle();
        profile = data;
      }

      if (!profile) {
        throw new Error('No se encontró el perfil del usuario en la base de datos');
      }

      const storedPassword = (profile.password ?? 'nuevo123').trim();
      const inputCurrent = currentPassword.trim();
      const isCurrentValid =
        storedPassword === currentPassword ||
        storedPassword === inputCurrent ||
        (storedPassword.length > 0 && storedPassword.toUpperCase() === inputCurrent.toUpperCase());

      if (!isCurrentValid) {
        throw new Error('La contraseña actual ingresada es incorrecta');
      }

      const { data: updatedRow, error: updateError } = await client
        .from('perfiles_usuarios')
        .update({
          password: cleanNewPassword,
          updated_at: new Date().toISOString(),
        })
        .eq('id', profile.id)
        .select('id, rut, password')
        .single();

      if (updateError || !updatedRow) {
        throw new Error(updateError?.message || 'No se pudo actualizar la contraseña en la base de datos');
      }

      // Sincronizar también en datos_personales si existe registro para este RUT / usuario
      const effectiveRut = (updatedRow.rut || normalizedRut || '').toUpperCase();
      if (effectiveRut) {
        await client
          .from('datos_personales')
          .update({
            password: cleanNewPassword,
            updated_at: new Date().toISOString(),
          })
          .ilike('rut', effectiveRut);
      }
    } else {
      // Fallback local
      const users = mockStore.getUsers();
      const idx = users.findIndex(
        u => u.id === userId || (normalizedRut && (u.rut || '').toUpperCase() === normalizedRut)
      );

      if (idx === -1) {
        throw new Error('No se encontró el usuario en el almacenamiento local');
      }

      if (users[idx].passwordHash !== currentPassword && users[idx].passwordHash !== currentPassword.trim()) {
        throw new Error('La contraseña actual ingresada es incorrecta');
      }
    }

    // Actualizar copia local en mockStore si existe
    const localUsers = mockStore.getUsers();
    const updatedLocalUsers = localUsers.map(u => {
      if (u.id === userId || (normalizedRut && (u.rut || '').toUpperCase() === normalizedRut)) {
        return { ...u, passwordHash: cleanNewPassword };
      }
      return u;
    });
    mockStore.saveUsers(updatedLocalUsers);
  }
/**
   * Procesa la solicitud de baja definitiva del usuario:
   * 1. Valida la contraseña actual ingresada.
   * 2. Verifica que no sea el usuario protegido ('blanger').
   * 3. Elimina definitivamente todos los registros asociados al RUT en Supabase:
   *    - postitulos
   *    - experiencia_laboral
   *    - datos_personales
   *    - perfiles_usuarios
   * 4. Sincroniza almacenamiento local y limpia la sesión.
   */
  static async deleteMyAccount(
    userId: string,
    rut: string | undefined,
    passwordConfirm: string
  ): Promise<void> {
    if (!passwordConfirm || !passwordConfirm.trim()) {
      throw new Error('Debe ingresar su contraseña actual para confirmar la baja definitiva');
    }

    const normalizedRut = rut ? this.normalizeRut(rut) : '';
    const client = getSupabaseClient();

    if (isSupabaseConfigured && client) {
      let profile: any = null;

      if (userId) {
        const { data } = await client
          .from('perfiles_usuarios')
          .select('id, rut, username, email, password')
          .eq('id', userId)
          .maybeSingle();
        profile = data;
      }

      if (!profile && normalizedRut) {
        const { data } = await client
          .from('perfiles_usuarios')
          .select('id, rut, username, email, password')
          .ilike('rut', normalizedRut)
          .maybeSingle();
        profile = data;
      }

      if (!profile) {
        throw new Error('No se encontró el registro del usuario');
      }

      if (isProtectedUser({ username: profile.username, user_email: profile.email, rut: profile.rut })) {
        throw new Error("El usuario 'blanger' está protegido por el sistema y no puede ser eliminado.");
      }

      const storedPassword = (profile.password ?? 'nuevo123').trim();
      const inputCurrent = passwordConfirm.trim();
      const isCurrentValid =
        storedPassword === passwordConfirm ||
        storedPassword === inputCurrent ||
        (storedPassword.length > 0 && storedPassword.toUpperCase() === inputCurrent.toUpperCase());

      if (!isCurrentValid) {
        throw new Error('La contraseña actual ingresada no es correcta');
      }

      // Eliminar registros asociados al RUT y user_id en Supabase
      const targetRut = profile.rut || normalizedRut;
      if (targetRut) {
        await client.from('postitulos').delete().ilike('rut', targetRut);
        await client.from('experiencia_laboral').delete().ilike('rut', targetRut);
        await client.from('datos_personales').delete().ilike('rut', targetRut);
      }

      if (profile.id) {
        await client.from('datos_personales').delete().eq('user_id', profile.id);
        const { error: deleteUserErr } = await client
          .from('perfiles_usuarios')
          .delete()
          .eq('id', profile.id);

        if (deleteUserErr) {
          throw new Error(deleteUserErr.message || 'Error al eliminar el usuario en la base de datos');
        }
      }
    } else {
      // Validar en mockStore
      const users = mockStore.getUsers();
      const user = users.find(u => u.id === userId || (normalizedRut && (u.rut || '').toUpperCase() === normalizedRut));
      if (!user) {
        throw new Error('No se encontró el usuario');
      }
      if (isProtectedUser({ username: user.username, email: user.email, rut: user.rut })) {
        throw new Error("El usuario 'blanger' está protegido por el sistema y no puede ser eliminado.");
      }
      if (user.passwordHash !== passwordConfirm.trim()) {
        throw new Error('La contraseña actual ingresada no es correcta');
      }
    }

    // Limpieza de almacenamiento local
    const currentUsers = mockStore.getUsers();
    mockStore.saveUsers(
      currentUsers.filter(u => u.id !== userId && (!normalizedRut || (u.rut || '').toUpperCase() !== normalizedRut))
    );

    if (normalizedRut) {
      mockStore.saveDatosPersonales(
        mockStore.getDatosPersonales().filter(d => d.user_id !== userId && (d.rut || '').toUpperCase() !== normalizedRut)
      );
      mockStore.savePostitulos(
        mockStore.getPostitulos().filter(p => (p.rut || '').toUpperCase() !== normalizedRut)
      );
      mockStore.saveExperiencias(
        mockStore.getExperiencias().filter(e => (e.rut || '').toUpperCase() !== normalizedRut)
      );
    }

    mockStore.setCurrentSessionUser(null);
    await PopMailService.logout();
  }
}
