import axios from 'axios';
import { getSession, clearSession, roleForUrl, setFlash } from '../utils/session';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 20000,
});

const isLoginCall = (url = '') => /\/auth\/login$/.test(url);

// The backend also answers 401 for a wrong *current password* on change-password.
// That is a form error, not an expired session, so it must not log the user out.
const isSessionFailure = (url = '', message = '') =>
  !isLoginCall(url) &&
  !/\/auth\/change-password$/.test(url) &&
  /not authorized|invalid token|token expired/i.test(message);

// Attach the bearer token that belongs to the area being called.
api.interceptors.request.use((config) => {
  const role = roleForUrl(config.url);
  if (role && !isLoginCall(config.url)) {
    const session = getSession(role);
    if (session?.token) config.headers.Authorization = `Bearer ${session.token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const role = roleForUrl(url);

    // Expired / invalid token on a protected call -> drop that role's session only.
    if (status === 401 && role && isSessionFailure(url, error.response?.data?.message)) {
      clearSession(role);
      setFlash('Your session has ended. Please sign in again.');
      window.dispatchEvent(new CustomEvent('auth:unauthorized', { detail: { role } }));
    }

    if (!error.response) {
      error.userMessage =
        error.code === 'ECONNABORTED'
          ? 'The server took too long to respond. Please try again.'
          : 'Cannot reach the server. Check your connection and try again.';
    } else {
      error.userMessage = error.response.data?.message || `Request failed (${status}).`;
    }
    error.isNetwork = !error.response;
    return Promise.reject(error);
  }
);

export const unwrap = (res) => res.data?.data;
export const errMsg = (e) => e?.userMessage || e?.message || 'Something went wrong.';

export default api;
