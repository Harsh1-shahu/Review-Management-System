import api, { unwrap } from './axios';

// role is one of: 'admin' | 'company' | 'employee'
// POST /{role}/auth/login   GET /{role}/auth/me   PUT /{role}/auth/change-password
export const login = (role, body) => api.post(`/${role}/auth/login`, body).then(unwrap);
export const me = (role) => api.get(`/${role}/auth/me`).then(unwrap);
export const changePassword = (role, body) =>
  api.put(`/${role}/auth/change-password`, body).then(unwrap);
