export type UserRole = 'Usuario' | 'Administrador' | 'Reclutador';

export interface UserProfile {
  id: string;
  rut?: string;
  username: string;
  email: string;
  rol: UserRole;
  acepta?: boolean;
  password?: string;
  created_at?: string;
  updated_at?: string;
}

export interface AuthState {
  user: UserProfile | null;
  loading: boolean;
  error: string | null;
}

export interface LoginCredentials {
  rut: string; // RUT chileno formato XXXXXXXX-X
  password: string;
}

export interface RegisterCredentials {
  rut: string;
  username: string;
  email: string;
  password: string;
  confirmPassword?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

