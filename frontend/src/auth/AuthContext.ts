import { createContext } from "react";

import type { AuthUser, AuthCredentials } from "../services/authApi";

export type AuthStatus = "loading" | "authenticated" | "anonymous" | "error";

export interface AuthContextValue {
  user: AuthUser | null;
  status: AuthStatus;
  error: string | null;

  login: (credentials: AuthCredentials) => Promise<void>;
  logout: () => Promise<void>;
  deleteAccount: (password: string) => Promise<void>;
  refreshSession: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
