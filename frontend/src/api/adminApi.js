import api, { unwrap } from "./axios";
export const getDashboardStats = () =>
  api.get("/admin/dashboard/stats").then(unwrap);
export const listCompanies = (params) =>
  api.get("/admin/companies", { params }).then(unwrap);
export const getCompany = (id) =>
  api.get(`/admin/companies/${id}`).then(unwrap);
export const createCompany = (body) =>
  api.post("/admin/companies", body).then(unwrap);
export const updateCompany = (id, body) =>
  api.put(`/admin/companies/${id}`, body).then(unwrap);
export const setCompanyStatus = (id, isActive) =>
  api.patch(`/admin/companies/${id}/status`, { isActive }).then(unwrap);
export const resetCompanyPassword = (id) =>
  api.put(`/admin/companies/${id}/reset-password`).then(unwrap);
export const deleteCompany = (id) =>
  api.delete(`/admin/companies/${id}`).then(unwrap);
export const getCompanyEmployees = (id) =>
  api.get(`/admin/companies/${id}/employees`).then(unwrap);
