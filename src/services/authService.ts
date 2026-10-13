import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';
import { UserProfile, LoginCredentials, RegisterCredentials } from '../types/auth.types';
import { mockStore, StoredUser } from './mockDataStore';

export class AuthService {
  /**
   * Resuelve el correo electrónico asociado a un nombre de usuario o retorna el input si ya es correo
   */
  private static async resolveEmail(identifier: string): Promise<string> {
    const trimmed = identifier.trim();
    if (trimmed.includes('@')) {
      return trimmed.toLowerCase();
    }

    // Si es un username conocido especial
    if (trimmed.toLowerCase() === 'admin') {
      return 'admin@local.test';
    }
    if (trimmed.toLowerCase() === 'reclutador') {
      return 'reclutador@local.test';
    }
    if (trimmed.toLowerCase() === 'candidato' || trimmed.toLowerCase() === 'gonzalo_perez') {
      return 'candidato1@test.cl';
    }
    if (trimmed.toLowerCase() === 'blanger') {
      return 'blanger@gmail.com';
    }

    const client = getSupabaseClient();
    if (client) {
      try {
        const { data, error } = await client
          .from('perfiles_usuarios')
          .select('email')
          .ilike('username', trimmed)
          .maybeSingle();

        if (!error && data?.email) {
          return data.email;
        }
      } catch (err) {
        console.warn('Error resolviendo email vía Supabase:', err);
      }
    }

    // Fallback store lookup
    const found = mockStore.getUsers().find(
      u => u.username.toLowerCase() === trimmed.toLowerCase()
    );
    if (found?.email) {
      return found.email;
    }

    // Si no se encuentra, asumir convención local
    return `${trimmed.toLowerCase()}@local.test`;
  }

  /**
   * Inicia sesión por Usuario o Correo y Contraseña
   */
  static async login(credentials: LoginCredentials): Promise<UserProfile> {
    const { identifier, password } = credentials;

    if (!identifier || !password) {
      throw new Error('Debe ingresar su usuario o correo y contraseña');
    }

    const email = await this.resolveEmail(identifier);
    const client = getSupabaseClient();

    // 1. Intentar con Supabase si está disponible y configurado
    if (isSupabaseConfigured && client) {
      try {
        const { data: authData, error: authError } = await client.auth.signInWithPassword({
          email,
          password,
        });

        if (authError) {
          if (authError.message === 'Invalid login credentials') {
            throw new Error('Usuario o contraseña incorrectos');
          }
          if (authError.message?.toLowerCase().includes('database error') || (authError.status && authError.status >= 500)) {
            console.warn('Error de infraestructura en Supabase GoTrue, intentando fallback local...', authError.message);
          } else {
            throw new Error(authError.message || 'Credenciales inválidas');
          }
        }

        if (authData?.user) {
          // Obtener perfil desde la tabla perfiles_usuarios
          const { data: profile, error: profileError } = await client
            .from('perfiles_usuarios')
            .select('*')
            .eq('id', authData.user.id)
            .maybeSingle();

          if (!profileError && profile) {
            return {
              id: profile.id,
              username: profile.username,
              email: profile.email || email,
              rol: profile.rol,
              created_at: profile.created_at,
              updated_at: profile.updated_at,
            };
          }

          // Si el perfil no se ha creado aún, usar metadatos
          return {
            id: authData.user.id,
            username: authData.user.user_metadata?.username || identifier,
            email: authData.user.email || email,
            rol: authData.user.user_metadata?.rol || 'Usuario',
          };
        }
      } catch (err: any) {
        if (err.message === 'Usuario o contraseña incorrectos' || err.message === 'Debe ingresar su usuario o correo y contraseña') {
          // Verificar si coincide con cuenta en mockStore como respaldo
          const users = mockStore.getUsers();
          const cleanId = identifier.trim().toLowerCase();
          const matchedUser = users.find(
            u => u.username.toLowerCase() === cleanId || u.email.toLowerCase() === cleanId
          );
          if (matchedUser && matchedUser.passwordHash === password) {
            const sessionProfile: UserProfile = {
              id: matchedUser.id,
              username: matchedUser.username,
              email: matchedUser.email,
              rol: matchedUser.rol,
              created_at: matchedUser.created_at,
            };
            mockStore.setCurrentSessionUser(sessionProfile);
            return sessionProfile;
          }
          throw err;
        }
        console.warn('Fallo de conexión a Supabase, intentando fallback local...', err);
      }
    }

    // 2. Fallback local / simulación si no hay API key o en modo offline
    const users = mockStore.getUsers();
    const cleanId = identifier.trim().toLowerCase();
    const matchedUser = users.find(
      u => u.username.toLowerCase() === cleanId || u.email.toLowerCase() === cleanId
    );

    if (!matchedUser) {
      throw new Error('Usuario o correo no encontrado');
    }

    if (matchedUser.passwordHash !== password) {
      throw new Error('Contraseña incorrecta');
    }

    const sessionProfile: UserProfile = {
      id: matchedUser.id,
      username: matchedUser.username,
      email: matchedUser.email,
      rol: matchedUser.rol,
      created_at: matchedUser.created_at,
    };

    mockStore.setCurrentSessionUser(sessionProfile);
    return sessionProfile;
  }

  /**
   * Registro público de un nuevo candidato (rol 'Usuario' por defecto)
   */
  static async register(credentials: RegisterCredentials): Promise<UserProfile> {
    const { username, email, password } = credentials;

    if (!username || !email || !password) {
      throw new Error('Todos los campos son obligatorios');
    }

    if (username.length < 3) {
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
        // Verificar unicidad de username
        const { data: existingUser } = await client
          .from('perfiles_usuarios')
          .select('id')
          .ilike('username', username.trim())
          .maybeSingle();

        if (existingUser) {
          throw new Error('El nombre de usuario ya se encuentra registrado');
        }

        const { data: authData, error: authError } = await client.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              username: username.trim(),
              rol: 'Usuario',
            },
          },
        });

        if (authError) {
          throw new Error(authError.message || 'Error al registrar usuario');
        }

        if (authData.user) {
          // Asegurar perfil
          const newProfile: UserProfile = {
            id: authData.user.id,
            username: username.trim(),
            email: email.trim(),
            rol: 'Usuario',
          };

          await client
            .from('perfiles_usuarios')
            .upsert(newProfile)
            .select()
            .maybeSingle();

          return newProfile;
        }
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
      u => u.username.toLowerCase() === username.trim().toLowerCase() ||
           u.email.toLowerCase() === email.trim().toLowerCase()
    );

    if (existing) {
      throw new Error('El nombre de usuario o correo ya se encuentra registrado');
    }

    const newLocalUser: StoredUser = {
      id: 'usr_' + Date.now(),
      username: username.trim(),
      email: email.trim(),
      rol: 'Usuario',
      passwordHash: password,
      created_at: new Date().toISOString(),
    };

    mockStore.saveUsers([...users, newLocalUser]);
    const sessionProfile: UserProfile = {
      id: newLocalUser.id,
      username: newLocalUser.username,
      email: newLocalUser.email,
      rol: newLocalUser.rol,
      created_at: newLocalUser.created_at,
    };

    mockStore.setCurrentSessionUser(sessionProfile);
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
  }

  /**
   * Obtiene la sesión activa actual
   */
  static async getCurrentUser(): Promise<UserProfile | null> {
    const client = getSupabaseClient();
    if (isSupabaseConfigured && client) {
      try {
        const { data: sessionData } = await client.auth.getSession();
        if (sessionData.session?.user) {
          const user = sessionData.session.user;
          const { data: profile } = await client
            .from('perfiles_usuarios')
            .select('*')
            .eq('id', user.id)
            .maybeSingle();

          if (profile) {
            return {
              id: profile.id,
              username: profile.username,
              email: profile.email || user.email || '',
              rol: profile.rol,
            };
          }
        }
      } catch (err) {
        console.warn('Error obteniendo sesión de Supabase:', err);
      }
    }

    return mockStore.getCurrentSessionUser();
  }
}
