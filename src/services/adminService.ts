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
}
