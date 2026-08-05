export interface AuthUser {
  sub: string;
  tenantId: string | null;
  platformAdmin?: boolean;
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("nivaa_access_token");
}

export function getStoredRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("nivaa_refresh_token");
}

export function setTokens(access: string, refresh: string) {
  localStorage.setItem("nivaa_access_token", access);
  localStorage.setItem("nivaa_refresh_token", refresh);
}

export function clearTokens() {
  localStorage.removeItem("nivaa_access_token");
  localStorage.removeItem("nivaa_refresh_token");
}

export function decodeToken(token: string): AuthUser | null {
  try {
    const payload = token.split(".")[1];
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
}

export function isAuthenticated(): boolean {
  const token = getStoredToken();
  if (!token) return false;
  const user = decodeToken(token);
  if (!user) return false;
  return true;
}
