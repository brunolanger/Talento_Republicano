export type UserRole = 'Usuario' | 'Administrador' | 'Reclutador';

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  rol: UserRole;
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
  identifier: string; // username or email
  password: string;
}

export interface RegisterCredentials {
  username: string;
  email: string;
  password: string;
  confirmPassword?: string;
}
