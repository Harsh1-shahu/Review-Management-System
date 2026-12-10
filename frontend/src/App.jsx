import { Navigate, Route, Routes } from 'react-router-dom';
import { ShieldCheck, Store, UserRound } from 'lucide-react';
import ProtectedRoute from './components/ProtectedRoute';
import AppShell from './components/AppShell';
import LoginPage from './components/LoginPage';

import Landing from './pages/shared/Landing';
import NotFound from './pages/shared/NotFound';
import ChangePasswordPage from './pages/shared/ChangePasswordPage';

import AdminDashboard from './pages/admin/AdminDashboard';
import CompanyList from './pages/admin/CompanyList';
import CompanyForm from './pages/admin/CompanyForm';
import CompanyDetails from './pages/admin/CompanyDetails';
import AdminProfile from './pages/admin/AdminProfile';

import CompanyDashboard from './pages/company/Dashboard';
import Employees from './pages/company/Employees';
import EmployeeForm from './pages/company/EmployeeForm';
import EmployeeDetails from './pages/company/EmployeeDetails';
import CompanyEmployeeQr from './pages/company/EmployeeQr';
import Suggestions from './pages/company/Suggestions';
import Reviews from './pages/company/Reviews';
import Analytics from './pages/company/Analytics';
import CompanyProfile from './pages/company/Profile';

import EmployeeHome from './pages/employee/EmployeeHome';
import EmployeeQr from './pages/employee/EmployeeQr';
import EmployeeActivity from './pages/employee/EmployeeActivity';
import EmployeeProfile from './pages/employee/EmployeeProfile';

import ReviewPage from './pages/customer/ReviewPage';

export default function App() {
  return (
    <div className="app-root">
      <Routes>
        <Route path="/" element={<Landing />} />

        {/* ---------- Customer (public) ---------- */}
        <Route path="/review/:qrToken" element={<ReviewPage />} />

        {/* ---------- Master admin ---------- */}
        <Route
          path="/admin/login"
          element={<LoginPage role="admin" title="Master admin" subtitle="Sign in to manage companies" idField="email" idLabel="Email" idType="email" idPlaceholder="admin@example.com" icon={ShieldCheck} home="/admin" />}
        />
        <Route path="/admin" element={<ProtectedRoute role="admin" />}>
          <Route element={<AppShell role="admin" />}>
            <Route index element={<AdminDashboard />} />
            <Route path="companies" element={<CompanyList />} />
            <Route path="companies/:id" element={<CompanyDetails />} />
            <Route path="profile" element={<AdminProfile />} />
          </Route>
          <Route element={<AppShell role="admin" nav={false} />}>
            <Route path="companies/new" element={<CompanyForm />} />
            <Route path="companies/:id/edit" element={<CompanyForm />} />
          </Route>
        </Route>

        {/* ---------- Company ---------- */}
        <Route
          path="/company/login"
          element={<LoginPage role="company" title="Business sign in" subtitle="Manage employees, QR codes and reviews" idField="loginId" idLabel="Login ID" idPlaceholder="Your company login ID" icon={Store} home="/company" pick="Forgot password? Contact Master Admin." />}
        />
        <Route path="/company" element={<ProtectedRoute role="company" />}>
          <Route element={<AppShell role="company" />}>
            <Route index element={<CompanyDashboard />} />
            <Route path="employees" element={<Employees />} />
            <Route path="suggestions" element={<Suggestions />} />
            <Route path="reviews" element={<Reviews />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="profile" element={<CompanyProfile />} />
          </Route>
          <Route element={<AppShell role="company" nav={false} />}>
            <Route path="change-password" element={<ChangePasswordPage role="company" />} />
            <Route path="employees/new" element={<EmployeeForm />} />
            <Route path="employees/:id" element={<EmployeeDetails />} />
            <Route path="employees/:id/edit" element={<EmployeeForm />} />
            <Route path="employees/:id/qr" element={<CompanyEmployeeQr />} />
          </Route>
        </Route>

        {/* ---------- Employee ---------- */}
        <Route
          path="/employee/login"
          element={<LoginPage role="employee" title="Employee sign in" subtitle="See your QR code and activity" idField="loginId" idLabel="Login ID" idPlaceholder="Login ID from your company" icon={UserRound} home="/employee" pick="Forgot password? Contact your company." />}
        />
        <Route path="/employee" element={<ProtectedRoute role="employee" />}>
          <Route element={<AppShell role="employee" />}>
            <Route index element={<EmployeeHome />} />
            <Route path="qr" element={<EmployeeQr />} />
            <Route path="activity" element={<EmployeeActivity />} />
            <Route path="profile" element={<EmployeeProfile />} />
          </Route>
          <Route element={<AppShell role="employee" nav={false} />}>
            <Route path="change-password" element={<ChangePasswordPage role="employee" />} />
          </Route>
        </Route>

        <Route path="/login" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  );
}
