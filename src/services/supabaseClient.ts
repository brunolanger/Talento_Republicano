import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Lectura de variables de entorno con soporte para prefijos Vite
const supabaseUrl = 
  import.meta.env.VITE_SUPABASE_URL || 
  'https://yqoiftfcptjknmsdipco.supabase.co';

const supabaseAnonKey = 
  import.meta.env.VITE_SUPABASE_ANON_KEY || 
  '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl && 
  supabaseAnonKey && 
  supabaseAnonKey !== 'tu_anon_public_key_aqui' &&
  supabaseAnonKey.length > 20
);

let _supabaseInstance: SupabaseClient | null = null;

if (isSupabaseConfigured) {
  try {
    _supabaseInstance = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    });
  } catch (err) {
    console.error('Error al inicializar cliente Supabase:', err);
  }
}

/**
 * Wrapper de acceso al cliente de Supabase para agnosticismo de dependencias
 */
export const getSupabaseClient = (): SupabaseClient | null => {
  return _supabaseInstance;
};

export const supabase = _supabaseInstance;
