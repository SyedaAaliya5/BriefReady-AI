import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { AuthProvider } from './context/AuthContext';
import { GuestRoute, ProtectedRoute } from './components';
import { RootLayout } from './layouts/RootLayout';
import { AuthLayout } from './layouts/AuthLayout';
import { WorkspaceLayout } from './layouts/WorkspaceLayout';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { MyProjectsPage } from './pages/MyProjectsPage';
import { NewProjectAnalysisPage } from './pages/NewProjectAnalysisPage';
import { ProjectWorkspacePage } from './pages/ProjectWorkspacePage';
import { AssumptionSimulatorPage } from './pages/AssumptionSimulatorPage';
import { SkillMatchingPage } from './pages/SkillMatchingPage';
import { SettingsPage } from './pages/SettingsPage';
import { ModulePlaceholderPage } from './pages/ModulePlaceholderPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PLACEHOLDER_MODULES } from './data/dashboardNav';

/**
 * Root application component configuring global contexts, route guards,
 * and client-side routing across public, auth, onboarding, and all 13
 * left-sidebar dashboard sections.
 */
export function App() {
  return (
    <AppProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public welcome / landing page */}
            <Route element={<RootLayout />}>
              <Route path="/" element={<LandingPage />} />
            </Route>

            {/* Authentication pages (redirect away when already logged in) */}
            <Route element={<GuestRoute />}>
              <Route element={<AuthLayout />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
              </Route>
            </Route>

            {/* Protected onboarding flow (requires login) */}
            <Route element={<ProtectedRoute />}>
              <Route path="/onboarding" element={<OnboardingPage />} />
            </Route>

            {/* Protected left-sidebar workspace (requires login AND complete profile) */}
            <Route element={<ProtectedRoute requireCompleteProfile />}>
              <Route element={<WorkspaceLayout />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route
                  path="/projects/new"
                  element={<NewProjectAnalysisPage />}
                />
                <Route
                  path="/projects/:projectId"
                  element={<ProjectWorkspacePage />}
                />
                <Route
                  path="/tools/assumptions"
                  element={<AssumptionSimulatorPage />}
                />
                <Route
                  path="/tools/skill-matching"
                  element={<SkillMatchingPage />}
                />
                <Route
                  path="/tools/smart-questions"
                  element={
                    <ModulePlaceholderPage
                      module={PLACEHOLDER_MODULES.smartQuestions}
                    />
                  }
                />
                <Route
                  path="/tools/impact-analysis"
                  element={
                    <ModulePlaceholderPage
                      module={PLACEHOLDER_MODULES.impactAnalysis}
                    />
                  }
                />
                <Route
                  path="/tools/brief-generator"
                  element={
                    <ModulePlaceholderPage
                      module={PLACEHOLDER_MODULES.briefGenerator}
                    />
                  }
                />
                <Route
                  path="/tools/deliverables"
                  element={
                    <ModulePlaceholderPage
                      module={PLACEHOLDER_MODULES.deliverables}
                    />
                  }
                />
                <Route
                  path="/tools/scope-change"
                  element={
                    <ModulePlaceholderPage
                      module={PLACEHOLDER_MODULES.scopeChange}
                    />
                  }
                />
                <Route
                  path="/tools/readiness-score"
                  element={
                    <ModulePlaceholderPage
                      module={PLACEHOLDER_MODULES.readinessScore}
                    />
                  }
                />
                <Route path="/projects" element={<MyProjectsPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>
            </Route>

            {/* Fallback route */}
            <Route element={<RootLayout />}>
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </AppProvider>
  );
}

export default App;
