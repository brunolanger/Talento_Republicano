import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';
import { CompleteCandidateProfile, DatosPersonales, Postitulo, ExperienciaLaboral } from '../types/curriculum.types';
import { mockStore } from './mockDataStore';
import { calculateTotalExperienceYears } from '../utils/dateCalculator';

export class AdminService {
  /**
   * Obtiene la lista completa de usuarios con su información curricular consolidada
   */
  static async getAllCandidates(): Promise<CompleteCandidateProfile[]> {
    const client = getSupabaseClient();

    if (isSupabaseConfigured && client) {
      try {
        // Consultar perfiles de usuario
        const { data: users, error: userError } = await client
          .from('perfiles_usuarios')
          .select('*')
          .order('created_at', { ascending: false });

        if (!userError && users && users.length > 0) {
          // Consultar datos personales
          const { data: allDatos } = await client.from('datos_personales').select('*');
          const { data: allPostitulos } = await client.from('postitulos').select('*');
          const { data: allExp } = await client.from('experiencia_laboral').select('*');

          const profiles: CompleteCandidateProfile[] = users.map(user => {
            const dp = (allDatos || []).find(d => d.user_id === user.id) || null;
            const postitulos = dp ? (allPostitulos || []).filter(p => p.rut === dp.rut) : [];
            const experiencias = dp ? (allExp || []).filter(e => e.rut === dp.rut) : [];
            const totalExperienciaAnos = calculateTotalExperienceYears(experiencias);

            return {
              user_id: user.id,
              username: user.username,
              user_email: user.email || '',
              rol: user.rol,
              datosPersonales: dp,
              postitulos,
              experiencias,
              totalExperienciaAnos,
            };
          });

          return profiles;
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

    return users.map(user => {
      const dp = datosList.find(d => d.user_id === user.id) || null;
      const postitulos = dp ? posList.filter(p => p.rut === dp.rut) : [];
      const experiencias = dp ? expList.filter(e => e.rut === dp.rut) : [];
      const totalExperienciaAnos = calculateTotalExperienceYears(experiencias);

      return {
        user_id: user.id,
        username: user.username,
        user_email: user.email,
        rol: user.rol,
        datosPersonales: dp,
        postitulos,
        experiencias,
        totalExperienciaAnos,
      };
    });
  }

  /**
   * Obtiene la ficha completa de un candidato específico por user_id o rut
   */
  static async getCandidateDetail(userIdOrRut: string): Promise<CompleteCandidateProfile | null> {
    const all = await this.getAllCandidates();
    return (
      all.find(
        c => c.user_id === userIdOrRut || c.datosPersonales?.rut === userIdOrRut
      ) || null
    );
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
    const rut = candidate.datosPersonales?.rut;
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
      currentUsers.filter(
        u => u.id !== userId && u.username.toLowerCase() !== candidate.username.toLowerCase()
      )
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

/**
 * Determina si un perfil de usuario corresponde a una cuenta protegida que no puede ser eliminada
 */
export const isProtectedUser = (user?: {
  username?: string;
  user_email?: string;
  email?: string;
  datosPersonales?: { rut?: string } | null;
  rut?: string;
} | null): boolean => {
  if (!user) return false;
  const username = (user.username || '').toLowerCase().trim();
  const email = (user.user_email || user.email || '').toLowerCase().trim();
  const rawRut = user.datosPersonales?.rut || user.rut || '';
  const rutClean = rawRut.replace(/[^0-9kK]/g, '').toLowerCase();

  return username === 'blanger' || email === 'blanger@gmail.com' || rutClean === '139614917';
};
