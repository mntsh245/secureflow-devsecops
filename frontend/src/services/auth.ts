import { apiRequest } from "./api";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  emailVerifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SessionInfo {
  id: string;
  rememberMe: boolean;
  userAgent: string | null;
  ipAddress: string | null;
  expiresAt: string;
  lastActiveAt: string;
  createdAt: string;
  isCurrent: boolean;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptTerms: true;
}

export interface LoginPayload {
  email: string;
  password: string;
  rememberMe: boolean;
}

export const authApi = {
  getMe: () => apiRequest<{ user: AuthUser }>("/users/me"),

  register: (payload: RegisterPayload) =>
    apiRequest<{ user: AuthUser; csrfToken: string; message: string }>(
      "/auth/register",
      { method: "POST", body: payload },
    ),

  login: (payload: LoginPayload) =>
    apiRequest<{ user: AuthUser; csrfToken: string }>("/auth/login", {
      method: "POST",
      body: payload,
    }),

  logout: () =>
    apiRequest<{ message: string }>("/auth/logout", { method: "POST" }),

  logoutAll: () =>
    apiRequest<{ message: string }>("/auth/logout-all", { method: "POST" }),

  verifyEmail: (token: string) =>
    apiRequest<{ user: AuthUser; message: string }>("/auth/verify-email", {
      method: "POST",
      body: { token },
    }),

  resendVerification: () =>
    apiRequest<{ message: string }>("/auth/resend-verification", {
      method: "POST",
    }),

  forgotPassword: (email: string) =>
    apiRequest<{ message: string }>("/auth/forgot-password", {
      method: "POST",
      body: { email },
    }),

  resetPassword: (payload: {
    token: string;
    password: string;
    confirmPassword: string;
  }) =>
    apiRequest<{ message: string }>("/auth/reset-password", {
      method: "POST",
      body: payload,
    }),

  updateProfile: (name: string) =>
    apiRequest<{ user: AuthUser; message: string }>("/users/me", {
      method: "PATCH",
      body: { name },
    }),

  changePassword: (payload: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) =>
    apiRequest<{ message: string; revokedOtherSessions: number }>(
      "/users/me/change-password",
      { method: "POST", body: payload },
    ),

  listSessions: () =>
    apiRequest<{ sessions: SessionInfo[] }>("/users/me/sessions"),

  revokeSession: (sessionId: string) =>
    apiRequest<{ message: string; loggedOutCurrent: boolean }>(
      `/users/me/sessions/${sessionId}`,
      { method: "DELETE" },
    ),
};
