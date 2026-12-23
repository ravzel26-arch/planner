import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AdminLayout } from './components/admin/AdminLayout';
import { PlannerLayout } from './components/planner/PlannerLayout';
import { AuthProvider, useAuth } from './context/AuthContext';
import { isAdminGateVerified } from './lib/adminGate';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminPaymentsPage } from './pages/admin/AdminPaymentsPage';
import { AdminResetsPage } from './pages/admin/AdminResetsPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { PaymentPage } from './pages/PaymentPage';
import { CarePage } from './pages/planner/CarePage';
import { FinancePage } from './pages/planner/FinancePage';
import { GoalsHabitsPage } from './pages/planner/GoalsHabitsPage';
import { PersonalLifePage } from './pages/planner/PersonalLifePage';
import { PlanningPage } from './pages/planner/PlanningPage';
import { SettingsPage } from './pages/planner/SettingsPage';
import { TodayOverviewPage } from './pages/planner/TodayOverviewPage';
import { WellnessPage } from './pages/planner/WellnessPage';
import { WorkStudyPage } from './pages/planner/WorkStudyPage';
import { RegisterPage } from './pages/RegisterPage';

function FullScreenLoader() {
  return (
    <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center">
      <Loader2 className="h-6 w-6 animate-spin text-[var(--accent)]" />
    </div>
  );
}

function PublicOnlyRoute({ children }: { children: ReactNode }) {
  const { user, isAdmin, hasPlannerAccess, loading } = useAuth();

  if (loading) return <FullScreenLoader />;
  if (user) {
    if (isAdmin) return <Navigate to="/admin" replace />;
    if (hasPlannerAccess) return <Navigate to="/planner" replace />;
    return <Navigate to="/payment" replace />;
  }
  return <>{children}</>;
}

function PaymentRoute({ children }: { children: ReactNode }) {
  const { user, isAdmin, hasPlannerAccess, loading } = useAuth();

  if (loading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" replace />;
  if (isAdmin) return <Navigate to="/admin" replace />;
  if (hasPlannerAccess) return <Navigate to="/planner" replace />;
  return <>{children}</>;
}

function PlannerRoute({ children }: { children: ReactNode }) {
  const { user, hasPlannerAccess, isAdmin, loading } = useAuth();

  if (loading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" replace />;
  if (!hasPlannerAccess && !isAdmin) return <Navigate to="/payment" replace />;
  return <>{children}</>;
}

function AdminRoute({ children }: { children: ReactNode }) {
  const { user, isAdmin, loading } = useAuth();

  if (loading) return <FullScreenLoader />;
  if (!user || !isAdmin || !isAdminGateVerified(user.id)) {
    return <Navigate to="/admin/login" replace />;
  }
  return <>{children}</>;
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />

          <Route
            path="/login"
            element={
              <PublicOnlyRoute>
                <LoginPage />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicOnlyRoute>
                <RegisterPage />
              </PublicOnlyRoute>
            }
          />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          <Route
            path="/payment"
            element={
              <PaymentRoute>
                <PaymentPage />
              </PaymentRoute>
            }
          />
          <Route
            path="/planner"
            element={
              <PlannerRoute>
                <PlannerLayout />
              </PlannerRoute>
            }
          >
            <Route index element={<TodayOverviewPage />} />
            <Route path="planning" element={<PlanningPage />} />
            <Route path="goals-habits" element={<GoalsHabitsPage />} />
            <Route path="care" element={<CarePage />} />
            <Route path="wellness" element={<WellnessPage />} />
            <Route path="finance" element={<FinancePage />} />
            <Route path="work-study" element={<WorkStudyPage />} />
            <Route path="personal" element={<PersonalLifePage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminLayout />
              </AdminRoute>
            }
          >
            <Route index element={<AdminPaymentsPage />} />
            <Route path="resets" element={<AdminResetsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
