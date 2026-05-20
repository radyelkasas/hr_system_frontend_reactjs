import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/AuthContext";
import { SettingsProvider } from "./context/SettingsContext";
import { NotificationProvider } from "./context/NotificationContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Dashboard from "./pages/Dashboard";
import Employees from "./pages/Employees";
import AddEmployee from "./pages/AddEmployee";
import EmployeeProfile from "./pages/EmployeeProfile";
import Attendance from "./pages/Attendance";
import Performance from "./pages/Performance";
import Payroll from "./pages/Payroll";
import Leaves from "./pages/Leaves";
import Departments from "./pages/Departments";
import Forms from "./pages/Forms";
import Reports from "./pages/Reports";
import Roles from "./pages/Roles";
import Settings from "./pages/Settings";
import PublicForm from "./pages/PublicForm";

const HR_PLUS = [
  "super_admin",
  "hr_admin",
  "hr_manager",
  "dept_manager",
  "viewer",
];
const HR_WRITE = ["super_admin", "hr_admin"];
const RBAC_VIEW = ["super_admin", "hr_admin"];
const PAYROLL = ["super_admin", "hr_admin", "finance", "viewer"];
const REPORTS = ["super_admin", "hr_admin", "hr_manager", "finance", "viewer"];
const LEAVES_ALL = [
  "super_admin",
  "hr_admin",
  "hr_manager",
  "dept_manager",
  "employee",
  "viewer",
];
const ATTENDANCE_ALL = [
  "super_admin",
  "hr_admin",
  "hr_manager",
  "dept_manager",
  "employee",
  "viewer",
];

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <SettingsProvider>
          <NotificationProvider>
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 3000,
                style: { borderRadius: "12px", fontSize: "14px" },
              }}
            />
            <Routes>
              {/* Public routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/submit/:formId" element={<PublicForm />} />

              {/* Protected routes */}
              <Route
                path="/*"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <Routes>
                        <Route path="/" element={<Dashboard />} />
                        <Route
                          path="/employees"
                          element={
                            <ProtectedRoute allowedRoles={HR_PLUS}>
                              <Employees />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/employees/add"
                          element={
                            <ProtectedRoute allowedRoles={HR_WRITE}>
                              <AddEmployee />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/employees/:id"
                          element={
                            <ProtectedRoute allowedRoles={HR_PLUS}>
                              <EmployeeProfile />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/attendance"
                          element={
                            <ProtectedRoute allowedRoles={ATTENDANCE_ALL}>
                              <Attendance />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/performance"
                          element={
                            <ProtectedRoute
                              allowedRoles={[
                                ...HR_PLUS.filter((r) => r !== "viewer"),
                                "viewer",
                              ]}
                            >
                              <Performance />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/payroll"
                          element={
                            <ProtectedRoute allowedRoles={PAYROLL}>
                              <Payroll />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/leaves"
                          element={
                            <ProtectedRoute allowedRoles={LEAVES_ALL}>
                              <Leaves />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/departments"
                          element={
                            <ProtectedRoute
                              allowedRoles={[...HR_WRITE, "viewer"]}
                            >
                              <Departments />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/forms"
                          element={
                            <ProtectedRoute allowedRoles={HR_WRITE}>
                              <Forms />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/roles"
                          element={
                            <ProtectedRoute allowedRoles={RBAC_VIEW}>
                              <Roles />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/reports"
                          element={
                            <ProtectedRoute allowedRoles={REPORTS}>
                              <Reports />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/settings"
                          element={
                            <ProtectedRoute allowedRoles={["super_admin"]}>
                              <Settings />
                            </ProtectedRoute>
                          }
                        />
                        <Route path="*" element={<Navigate to="/" replace />} />
                      </Routes>
                    </Layout>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </NotificationProvider>
        </SettingsProvider>
      </AuthProvider>
    </Router>
  );
}
