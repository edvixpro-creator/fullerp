const TOKEN_KEY = "affiliate_portal_jwt";
const BASE = (import.meta.env.BASE_URL || "/affiliate-portal/").replace(/\/$/, "");

export function getAffToken(): string | null {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}

export function setAffToken(token: string): void {
  try { localStorage.setItem(TOKEN_KEY, token); } catch {}
}

export function clearAffToken(): void {
  try { localStorage.removeItem(TOKEN_KEY); } catch {}
}

export function authHeaders(): Record<string, string> {
  const token = getAffToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function logoutAffiliate(): void {
  clearAffToken();
  window.location.replace(window.location.origin + BASE + "/login");
}
