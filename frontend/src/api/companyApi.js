import api, { unwrap } from './axios';

// ---- profile ----
export const getProfile = () => api.get('/company/profile').then(unwrap);
export const updateProfile = (body) => api.put('/company/profile', body).then(unwrap);
export const getDashboard = () => api.get('/company/dashboard').then(unwrap);

// ---- employees ----
export const listEmployees = (params) => api.get('/company/employees', { params }).then(unwrap);
export const getEmployee = (id) => api.get(`/company/employees/${id}`).then(unwrap);
export const createEmployee = (body) => api.post('/company/employees', body).then(unwrap);
export const updateEmployee = (id, body) => api.put(`/company/employees/${id}`, body).then(unwrap);
export const setEmployeeStatus = (id, isActive) =>
  api.patch(`/company/employees/${id}/status`, { isActive }).then(unwrap);
export const deleteEmployee = (id) => api.delete(`/company/employees/${id}`).then(unwrap);
export const resetEmployeeLogin = (id) =>
  api.put(`/company/employees/${id}/reset-password`).then(unwrap);
export const getEmployeeQr = (id) => api.get(`/company/employees/${id}/qrcode`).then(unwrap);
export const regenerateEmployeeQr = (id) =>
  api.post(`/company/employees/${id}/qrcode/regenerate`).then(unwrap);

// Pages through every employee (backend caps limit at 100).
export async function listAllEmployees() {
  const all = [];
  let page = 1;
  let pages = 1;
  do {
    const data = await listEmployees({ page, limit: 100 });
    all.push(...data.employees);
    pages = data.pagination?.pages || 1;
    page += 1;
  } while (page <= pages && page <= 20);
  return all;
}

/**
 * Company dashboard numbers.
 *
 * NOTE: GET /company/dashboard currently returns a hard-coded zero `stats`
 * object, so the real figures are assembled from the endpoints that do
 * compute them: employees list, review stats.
 */
export async function getDashboardData() {
  const [base, employees, reviewStats] = await Promise.all([
    getDashboard(),
    listAllEmployees(),
    api.get('/company/reviews/stats').then(unwrap),
  ]);
  const active = employees.filter((e) => e.isActive).length;
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  (reviewStats.ratingBreakdown || []).forEach((r) => {
    distribution[r.rating] = r.count;
  });
  return {
    company: base.company,
    stats: {
      totalEmployees: employees.length,
      activeEmployees: active,
      inactiveEmployees: employees.length - active,
      totalScans: employees.reduce((sum, e) => sum + (e.scanCount || 0), 0),
      totalReviews: reviewStats.totalReviews || 0,
      averageRating: reviewStats.averageRating || 0,
      ratingDistribution: distribution,
    },
  };
}
