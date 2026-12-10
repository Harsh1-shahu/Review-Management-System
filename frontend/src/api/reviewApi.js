import api, { unwrap } from './axios';

// Company-side, read-only review history & analytics.
export const listReviews = (params) => api.get('/company/reviews', { params }).then(unwrap);
export const getReview = (id) => api.get(`/company/reviews/${id}`).then(unwrap);
export const getEmployeeReviews = (id, params) =>
  api.get(`/company/reviews/employee/${id}`, { params }).then(unwrap);
export const getReviewStats = () => api.get('/company/reviews/stats').then(unwrap);
export const getSessionStats = () => api.get('/company/reviews/sessions/stats').then(unwrap);
