import api, { unwrap } from './axios';

export const listSuggestions = (params) => api.get('/company/suggestions', { params }).then(unwrap);
export const createSuggestion = (body) => api.post('/company/suggestions', body).then(unwrap);
export const updateSuggestion = (id, body) => api.put(`/company/suggestions/${id}`, body).then(unwrap);
export const deleteSuggestion = (id) => api.delete(`/company/suggestions/${id}`).then(unwrap);
export const seedDefaults = (force = false) =>
  api.post('/company/suggestions/seed-defaults', null, { params: force ? { force: true } : {} }).then(unwrap);
