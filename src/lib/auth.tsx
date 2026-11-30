"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  fetchCurrentAuth,
  logoutAllOtherSessions,
  logoutCurrentSession,
  setCsrfToken,
} from "./api";
import type { LoginStepResponse, UserProfile, UserRole } from "./types";

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: "Super Administrateur",
  admin: "Administrateur",
  partner_jurist: "Juriste Partenaire",
  auditor: "Auditeur (Lecture seule)",
};

export function hasAnyRole(role: UserRole | undefined | null, allowed: UserRole[]): boolean {
  if (!role) return false;
  return allowed.includes(role);
}

export function canWriteEscalations(role: UserRole | undefined | null): boolean {
  return hasAnyRole(role, ["super_admin", "admin", "partner_jurist"]);
}

export function canManageCorpus(role: UserRole | undefined | null): boolean {
  return hasAnyRole(role, ["super_admin", "admin"]);
}

export function canManageUsers(role: UserRole | undefined | null): boolean {
  return hasAnyRole(role, ["super_admin", "admin"]);
}

export function canManageSecuritySettings(role: UserRole | undefined | null): boolean {
  return role === "super_admin";
}

export interface AuthContextValue {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  csrfToken: string;
  refreshSession: () => Promise<UserProfile | null>;
  setAuthenticatedSession: (response: Pick<LoginStepResponse, "user" | "csrf_token">) => void;
  updateLocalUser: (user: UserProfile) => void;
  logout: () => Promise<void>;
  logoutAllOthers: (keepCurrent?: boolean) => Promise<number>;
}

const DEFAULT_AUTH_CONTEXT: AuthContextValue = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  csrfToken: "",
  refreshSession: async () => null,
  setAuthenticatedSession: () => {},
  updateLocalUser: () => {},
  logout: async () => {},
  logoutAllOthers: async () => 0,
};

const AuthContext = createContext<AuthContextValue>(DEFAULT_AUTH_CONTEXT);

export function AuthProvider({
  children,
  initialUser = null,
}: {
  children: React.ReactNode;
  initialUser?: UserProfile | null;
}) {
  const [user, setUser] = useState<UserProfile | null>(initialUser);
  const [csrfTokenState, setCsrfTokenState] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(!initialUser);

  const setAuthenticatedSession = useCallback(
    (response: Pick<LoginStepResponse, "user" | "csrf_token">) => {
      setUser(response.user);
      const token = response.csrf_token || "";
      setCsrfTokenState(token);
      if (token) setCsrfToken(token);
    },
    []
  );

  const updateLocalUser = useCallback((nextUser: UserProfile) => {
    setUser(nextUser);
  }, []);

  const refreshSession = useCallback(async (): Promise<UserProfile | null> => {
    setIsLoading(true);
    try {
      const resp = await fetchCurrentAuth();
      if (resp && resp.status === "authenticated" && resp.user) {
        setUser(resp.user);
        const token = resp.csrf_token || "";
        setCsrfTokenState(token);
        if (token) setCsrfToken(token);
        return resp.user;
      }
      setUser(null);
      setCsrfTokenState("");
      setCsrfToken("");
      return null;
    } catch {
      setUser(null);
      setCsrfTokenState("");
      setCsrfToken("");
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialUser) {
      setIsLoading(false);
      return;
    }
    let active = true;
    const bootstrapSession = async () => {
      try {
        const resp = await fetchCurrentAuth();
        if (!active) return;
        if (resp && resp.status === "authenticated" && resp.user) {
          setUser(resp.user);
          const token = resp.csrf_token || "";
          setCsrfTokenState(token);
          if (token) setCsrfToken(token);
        } else {
          setUser(null);
          setCsrfTokenState("");
        }
      } catch {
        if (!active) return;
        setUser(null);
        setCsrfTokenState("");
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void bootstrapSession();
    return () => {
      active = false;
    };
  }, [initialUser]);

  const logout = useCallback(async () => {
    try {
      await logoutCurrentSession();
    } finally {
      setUser(null);
      setCsrfTokenState("");
      setCsrfToken("");
    }
  }, []);

  const logoutAllOthers = useCallback(async (keepCurrent = true) => {
    const count = await logoutAllOtherSessions(keepCurrent);
    if (!keepCurrent) {
      setUser(null);
      setCsrfTokenState("");
      setCsrfToken("");
    }
    return count;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      csrfToken: csrfTokenState,
      refreshSession,
      setAuthenticatedSession,
      updateLocalUser,
      logout,
      logoutAllOthers,
    }),
    [
      user,
      isLoading,
      csrfTokenState,
      refreshSession,
      setAuthenticatedSession,
      updateLocalUser,
      logout,
      logoutAllOthers,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Hook d'accès à la session partenaire/admin authentifiée.
 * Renvoie un contexte invité neutre si appelé hors <AuthProvider> (ex. tests unitaires isolés).
 */
export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
