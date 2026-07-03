/**
 * Authentication Context - Manages login state across the app.
 * Provides: user info, login/logout/register, token management.
 */
import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import {
  loginUser, registerUser, logoutUser,
  getCurrentUser, getStoredUser, isAuthenticated,
} from '@/lib/api';
import type { AuthUser } from '@/lib/api';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  isLoggedIn: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string, email?: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  isLoggedIn: false,
  login: async () => {},
  register: async () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore session on mount
  useEffect(() => {
    const stored = getStoredUser();
    if (stored && isAuthenticated()) {
      setUser(stored);
      // Validate token in background
      getCurrentUser().then(validUser => {
        if (validUser) setUser(validUser);
        else setUser(null);
      }).catch(() => setUser(null));
    }
    setLoading(false);
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const resp = await loginUser(username, password);
    setUser(resp.user);
  }, []);

  const register = useCallback(async (username: string, password: string, email?: string) => {
    const resp = await registerUser(username, password, email);
    setUser(resp.user);
  }, []);

  const logout = useCallback(() => {
    logoutUser();
    setUser(null);
    window.location.reload();
  }, []);

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      isLoggedIn: !!user,
      login,
      register,
      logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
