import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { UserProfile, UserRole, LoginCredentials, RegisterCredentials, ChangePasswordPayload } from '../types/auth.types';
import { AuthService } from '../services/authService';
import { mockStore } from '../services/mockDataStore';

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  error: string | null;
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (credentials: RegisterCredentials) => Promise<void>;
  changePassword: (payload: ChangePasswordPayload) => Promise<void>;
  acceptTerms: () => Promise<void>;
  rejectTerms: () => Promise<void>;
  deleteAccount: (password: string) => Promise<void>;
  logout: () => Promise<void>;
  switchDemoRole: (role: UserRole) => void;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Cargar sesión inicial
  useEffect(() => {
    let isMounted = true;

    async function initSession() {
      try {
        setLoading(true);
        const currentUser = await AuthService.getCurrentUser();
        if (isMounted) {
          setUser(currentUser);
        }
      } catch (err: any) {
        console.warn('Error al verificar sesión inicial:', err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    initSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const login = async (credentials: LoginCredentials) => {
    try {
      setLoading(true);
      setError(null);
      const profile = await AuthService.login(credentials);
      setUser(profile);
    } catch (err: any) {
      const msg = err.message || 'Error al iniciar sesión';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const register = async (credentials: RegisterCredentials) => {
    try {
      setLoading(true);
      setError(null);
      const profile = await AuthService.register(credentials);
      setUser(profile);
    } catch (err: any) {
      const msg = err.message || 'Error al registrar candidato';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const changePassword = async (payload: ChangePasswordPayload) => {
    if (!user) {
      throw new Error('Debe iniciar sesión para cambiar su contraseña');
    }
    await AuthService.changePassword(user.id, user.rut, payload);
  };

  const acceptTerms = async () => {
    if (!user) {
      throw new Error('Debe iniciar sesión para aceptar los términos y condiciones');
    }
    await AuthService.acceptTerms(user.id, user.rut);
    setUser(prev => (prev ? { ...prev, acepta: true } : prev));
  };

  const rejectTerms = async () => {
    if (!user) {
      throw new Error('Debe iniciar sesión para rechazar los términos y condiciones');
    }
    await AuthService.rejectTerms(user.id, user.rut);
    setUser(prev => (prev ? { ...prev, acepta: false } : prev));
  };

  const deleteAccount = async (password: string) => {
    if (!user) {
      throw new Error('Debe iniciar sesión para solicitar la baja definitiva');
    }
    await AuthService.deleteMyAccount(user.id, user.rut, password);
    setUser(null);
    setError(null);
  };

  const logout = async () => {
    try {
      setLoading(true);
      await AuthService.logout();
      setUser(null);
      setError(null);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Conmutador rápido de rol para facilitar la evaluación y testing directo
   */
  const switchDemoRole = (role: UserRole) => {
    const users = mockStore.getUsers();
    const targetUser = users.find(u => u.rol === role);
    if (targetUser) {
      const profile: UserProfile = {
        id: targetUser.id,
        rut: targetUser.rut,
        username: targetUser.username,
        email: targetUser.email,
        rol: targetUser.rol,
      };
      mockStore.setCurrentSessionUser(profile);
      setUser(profile);
      setError(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        login,
        register,
        changePassword,
        acceptTerms,
        rejectTerms,
        deleteAccount,
        logout,
        switchDemoRole,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe ser utilizado dentro de un AuthProvider');
  }
  return context;
};
