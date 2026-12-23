import type { User } from '@supabase/supabase-js';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  getCurrentSessionWithAccess,
  loginCustomer,
  logoutCustomer,
  registerCustomer,
  supabase,
  type LoginCustomerInput,
  type Payment,
  type Profile,
  type Purchase,
  type RegisterCustomerInput,
  type SessionWithAccess,
} from '@backend/index';
import { clearAdminGateVerified } from '../lib/adminGate';

export type AuthContextValue = {
  user: User | null;
  profile: Profile | null;
  hasPlannerAccess: boolean;
  isAdmin: boolean;
  latestPurchase: Purchase | null;
  latestPayment: Payment | null;
  loading: boolean;
  refreshSession: () => Promise<SessionWithAccess>;
  login: (input: LoginCustomerInput) => Promise<SessionWithAccess>;
  register: (input: RegisterCustomerInput) => Promise<SessionWithAccess>;
  logout: () => Promise<void>;
};

const EMPTY_SESSION: SessionWithAccess = {
  user: null,
  profile: null,
  hasPlannerAccess: false,
  isAdmin: false,
  latestPurchase: null,
  latestPayment: null,
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionWithAccess>(EMPTY_SESSION);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshSession = useCallback(async (): Promise<SessionWithAccess> => {
    try {
      const next = await getCurrentSessionWithAccess();
      setState(next);
      return next;
    } catch {
      setState(EMPTY_SESSION);
      return EMPTY_SESSION;
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      try {
        const next = await getCurrentSessionWithAccess();
        if (active) {
          setState(next);
        }
      } catch {
        if (active) {
          setState(EMPTY_SESSION);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void bootstrap();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (!session) {
        clearAdminGateVerified();
        setState(EMPTY_SESSION);
        setLoading(false);
        return;
      }
      void refreshSession().finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [refreshSession]);

  const login = useCallback(async (input: LoginCustomerInput): Promise<SessionWithAccess> => {
    const result = await loginCustomer(input);
    setState(result);
    return result;
  }, []);

  const register = useCallback(
    async (input: RegisterCustomerInput): Promise<SessionWithAccess> => {
      await registerCustomer(input);
      const result = await getCurrentSessionWithAccess();
      setState(result);
      return result;
    },
    []
  );

  const logout = useCallback(async (): Promise<void> => {
    clearAdminGateVerified();
    await logoutCustomer();
    setState(EMPTY_SESSION);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      loading,
      refreshSession,
      login,
      register,
      logout,
    }),
    [state, loading, refreshSession, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
