import { useState, useEffect, useCallback, useRef } from "react";

import type { ReactNode } from "react";

import { AuthContext } from "./AuthContext";
import type { AuthStatus } from "./AuthContext";

import {
  loginUser,
  logoutUser,
  deleteAccount as deleteAccountRequest,
  getCurrentUser,
} from "../services/authApi";

import type { AuthUser, AuthCredentials } from "../services/authApi";

import { ApiError } from "../services/apiClient";

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [error, setError] = useState<string | null>(null);

  const requestVersion = useRef(0);

  const applySessionError = useCallback((cause: unknown) => {
    setUser(null);

    if (cause instanceof ApiError && cause.status === 401) {
      setStatus("anonymous");
      setError(null);
    } else {
      setStatus("error");
      setError(cause instanceof Error ? cause.message : "Oturum kontrol edilemedi.");
    }
  }, []);

  useEffect(() => {
    const version = ++requestVersion.current;

    void getCurrentUser()
      .then((currentUser) => {
        if (version !== requestVersion.current) return;

        setUser(currentUser);
        setStatus("authenticated");
        setError(null);
      })
      .catch((cause: unknown) => {
        if (version !== requestVersion.current) return;

        applySessionError(cause);
      });

    return () => {
      requestVersion.current += 1;
    };
  }, [applySessionError]);

  const refreshSession = useCallback(async () => {
    const version = ++requestVersion.current;

    setStatus("loading");
    setError(null);

    try {
      const currentUser = await getCurrentUser();

      if (version !== requestVersion.current) return;

      setUser(currentUser);
      setStatus("authenticated");
      setError(null);
    } catch (cause) {
      if (version !== requestVersion.current) return;

      applySessionError(cause);
    }
  }, [applySessionError]);

  async function login(credentials: AuthCredentials): Promise<void> {
    const version = ++requestVersion.current;

    setError(null);

    try {
      const authenticatedUser = await loginUser(credentials);

      if (version !== requestVersion.current) return;

      setUser(authenticatedUser);
      setStatus("authenticated");
    } catch (cause) {
      if (version === requestVersion.current) {
        setUser(null);

        setStatus(
          cause instanceof ApiError && cause.status >= 400 && cause.status < 500
            ? "anonymous"
            : "error",
        );

        setError(cause instanceof Error ? cause.message : "Giris yapilamadi.");
      }

      throw cause;
    }
  }

  async function logout(): Promise<void> {
    const version = ++requestVersion.current;

    setError(null);

    try {
      await logoutUser();

      if (version !== requestVersion.current) return;

      setUser(null);
      setStatus("anonymous");
    } catch (cause) {
      if (version === requestVersion.current) {
        if (cause instanceof ApiError && cause.status === 401) {
          setUser(null);
          setStatus("anonymous");
          return;
        }

        setError(cause instanceof Error ? cause.message : "Cikis yapilamadi.");
      }

      throw cause;
    }
  }

  async function deleteAccount(password: string): Promise<void> {
    const version = ++requestVersion.current;
    await deleteAccountRequest(password);
    if (version !== requestVersion.current) return;
    setUser(null);
    setError(null);
    setStatus("anonymous");
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        status,
        error,
        login,
        logout,
        deleteAccount,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
