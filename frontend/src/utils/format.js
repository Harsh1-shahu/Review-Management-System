export const initials = (name = '') =>
  name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('') || '?';

export const formatDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
};

export const formatDateTime = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
};

export const timeAgo = (iso) => {
  if (!iso) return 'Never';
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'Just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`;
  return formatDate(iso);
};

export const num = (n) => (Number(n) || 0).toLocaleString();
export const avg = (n) => (Number(n) || 0).toFixed(1);

export const isEmail = (v) => /^\S+@\S+\.\S+$/.test(v);
// Accepts a local number or a leading + and digits (E.164-ish), 7-15 digits
// total, not starting with 0. `cleanPhone` below strips separators first.
export const isPhone = (v) => /^\+?[1-9]\d{6,14}$/.test(v);
// Keeps only a leading "+" and digits — used on every keystroke in phone fields.
export const cleanPhone = (v) => {
  const trimmed = v.replace(/^\s+/, '');
  const plus = trimmed.startsWith('+') ? '+' : '';
  return plus + trimmed.replace(/[^\d]/g, '').slice(0, 15);
};
// Removes leading spaces and collapses runs of internal whitespace down to a
// single space, without trimming trailing space while the user is still typing.
export const sanitizeInput = (v) => v.replace(/^\s+/, '').replace(/ {2,}/g, ' ');
export const isUrl = (v) => {
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};

// Remove empty-string keys so optional fields are not sent as ''
export const compact = (obj) =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== '' && v !== undefined && v !== null));
