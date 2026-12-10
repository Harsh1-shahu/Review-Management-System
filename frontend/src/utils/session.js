// Three fully separate sessions (admin / company / employee).
// Each role keeps its own token + user object so they never mix.
export const ROLES = ['admin', 'company', 'employee'];

const key = (role) => `rm.session.${role}`;

export function getSession(role) {
  try {
    const raw = localStorage.getItem(key(role));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.token ? parsed : null;
  } catch {
    return null;
  }
}

export function setSession(role, session) {
  try {
    localStorage.setItem(key(role), JSON.stringify(session));
  } catch {
    /* storage unavailable (private mode) – session lives in memory only */
  }
}

export function clearSession(role) {
  try {
    localStorage.removeItem(key(role));
  } catch {
    /* ignore */
  }
}

// Every protected backend route is namespaced: /admin/*, /company/*, /employee/*
export function roleForUrl(url = '') {
  const m = url.match(/^\/?(admin|company|employee)(\/|$)/);
  return m ? m[1] : null;
}

export const FLASH_KEY = 'rm.flash';
export function setFlash(msg) {
  try { sessionStorage.setItem(FLASH_KEY, msg); } catch { /* ignore */ }
}
export function takeFlash() {
  try {
    const v = sessionStorage.getItem(FLASH_KEY);
    if (v) sessionStorage.removeItem(FLASH_KEY);
    return v;
  } catch {
    return null;
  }
}
