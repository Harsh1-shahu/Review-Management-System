import api, { unwrap } from './axios';

// Logged-in employee's own data (/api/employee/*)
export const getMyDashboard = () => api.get('/employee/dashboard').then(unwrap);
export const getMyProfile = () => api.get('/employee/profile').then(unwrap);
export const getMyQr = () => api.get('/employee/qrcode').then(unwrap);
export const getMyActivity = (params) => api.get('/employee/activity', { params }).then(unwrap);
