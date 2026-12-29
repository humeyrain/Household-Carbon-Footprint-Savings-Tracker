import { apiRequest } from "./apiClient";

export interface AuthUser {
  id: string;
  email: string;
}

export interface AuthCredentials {
  email: string;
  password: string;
}

export function registerUser(credentials: AuthCredentials): Promise<AuthUser> {
  return apiRequest<AuthUser>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
}

export function loginUser(credentials: AuthCredentials): Promise<AuthUser> {
  return apiRequest<AuthUser>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
}

export function getCurrentUser(): Promise<AuthUser> {
  return apiRequest<AuthUser>("/api/auth/me");
}

export function logoutUser(): Promise<{ message: string }> {
  return apiRequest<{ message: string }>("/api/auth/logout", {
    method: "POST",
  });
}

export function deleteAccount(password: string): Promise<void> {
  return apiRequest<void>("/api/auth/account", {
    method: "DELETE",
    body: JSON.stringify({ password, confirmDeletion: true }),
  });
}
