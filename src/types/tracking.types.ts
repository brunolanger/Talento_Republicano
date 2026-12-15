/**
 * Tipos para la auditoría y estadísticas de clics de reclutadores
 * e ingresos (logins) de los propios usuarios a la plataforma.
 */

export interface CandidateClickLogEntry {
  id?: string;
  candidato_rut: string;
  candidato_nombre?: string;
  reclutador_id?: string;
  reclutador_rut?: string;
  reclutador_username: string;
  reclutador_email?: string;
  reclutador_rol?: string;
  created_at: string;
}

export interface UserLoginLogEntry {
  id?: string;
  usuario_id?: string;
  usuario_rut: string;
  usuario_username?: string;
  usuario_email?: string;
  usuario_rol?: string;
  created_at: string;
}

export interface RecruiterClickBreakdown {
  reclutadorUsername: string;
  reclutadorRut?: string;
  reclutadorEmail?: string;
  reclutadorRol?: string;
  count: number;
  lastClick: string;
}

export interface AccountCreatorInfo {
  adminId?: string;
  adminRut?: string;
  adminUsername: string;
  adminFullName?: string;
  adminEmail?: string;
  createdAt?: string;
}

export interface CandidateClickSummary {
  rut: string;
  nombreCompleto: string;
  totalClicks: number; // N° Veces Click por Reclutador
  ultimaFechaClick: string; // Fecha de Click más reciente (vacío si solo tiene ingresos)
  primerClick: string;
  uniqueRecruitersCount: number;
  clicksByRecruiter: RecruiterClickBreakdown[];
  logs: CandidateClickLogEntry[];
  totalUserLogins: number; // N° veces que el propio usuario ha ingresado a la plataforma
  ultimaFechaIngreso: string; // Última fecha de ingreso del propio usuario
  loginLogs: UserLoginLogEntry[];
  createdByAdmin: AccountCreatorInfo | null; // Administrador que creó la cuenta
}

export interface OverallClickMetrics {
  totalClicks: number;
  totalCandidatesViewed: number;
  totalActiveRecruiters: number;
  avgClicksPerCandidate: number;
  totalUserLogins: number;
}
