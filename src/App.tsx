import { Navigate, Route, Routes } from "react-router-dom";
import GuestRoute from "./components/router/GuestRoute";
import ProtectedRoute from "./components/router/ProtectedRoute";
import DashboardLayout from "./components/layout/DashboardLayout";
import LoginPage from "./pages/LoginPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import DashboardPage from "./pages/DashboardPage";
import ContactsListPage from "./pages/ContactsListPage";
import ContactCreatePage from "./pages/ContactCreatePage";
import ContactEditPage from "./pages/ContactEditPage";
import ContactDetailsPage from "./pages/ContactDetailsPage";
import ProfilePage from "./pages/ProfilePage";
import PermissionsPage from "./pages/PermissionsPage";
import SmsSettingsPage from "./pages/SmsSettingsPage";
import SmsLogsPage from "./pages/SmsLogsPage";
import ServicesListPage from "./pages/ServicesListPage";
import ServiceCreatePage from "./pages/ServiceCreatePage";
import ServiceEditPage from "./pages/ServiceEditPage";
import PersonnelPage from "./pages/PersonnelPage";
import TodayServicesPage from "./pages/TodayServicesPage";
import WeekServicesPage from "./pages/WeekServicesPage";
import MonthServicesPage from "./pages/MonthServicesPage";
import CallReportsPage from "./pages/CallReportsPage";
import CasesListPage from "./pages/cases/CasesListPage";
import CaseCreatePage from "./pages/cases/CaseCreatePage";
import CaseDetailsPage from "./pages/cases/CaseDetailsPage";
import CaseEditPage from "./pages/cases/CaseEditPage";
import UserManagementPage from "./pages/UserManagementPage";

export default function App() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/auth/login" element={<LoginPage />} />
        <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route
            path="/calls/today"
            element={<CallReportsPage period="today" />}
          />
          <Route
            path="/calls/yesterday"
            element={<CallReportsPage period="yesterday" />}
          />
          <Route
            path="/calls/week"
            element={<CallReportsPage period="week" />}
          />
          <Route path="/services" element={<ServicesListPage />} />
          <Route path="/services/new" element={<ServiceCreatePage />} />
          <Route path="/services/:id/edit" element={<ServiceEditPage />} />
          <Route path="/personnel" element={<PersonnelPage />} />
          <Route path="/contacts" element={<ContactsListPage />} />
          <Route path="/contacts/new" element={<ContactCreatePage />} />
          <Route path="/contacts/:id" element={<ContactDetailsPage />} />
          <Route path="/contacts/:id/edit" element={<ContactEditPage />} />
          <Route path="/cases" element={<CasesListPage />} />
          <Route path="/cases/new" element={<CaseCreatePage />} />
          <Route path="/cases/:id" element={<CaseDetailsPage />} />
          <Route path="/cases/:id/edit" element={<CaseEditPage />} />
          <Route
            path="/service-requests/today"
            element={<TodayServicesPage />}
          />
          <Route path="/service-requests/week" element={<WeekServicesPage />} />
          <Route
            path="/service-requests/month"
            element={<MonthServicesPage />}
          />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/permissions" element={<PermissionsPage />} />
          <Route path="/settings" element={<SmsSettingsPage />} />
          <Route path="/sms/logs" element={<SmsLogsPage />} />
          <Route path="/settings/users" element={<UserManagementPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
