import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { AuthProvider } from './context/AuthContext';
import { GuestRoute, ProtectedRoute } from './components';
import { RootLayout } from './layouts/RootLayout';
import { AuthLayout } from './layouts/AuthLayout';
import { WorkspaceLayout } from './layouts/WorkspaceLayout';

// Route-level code splitting for fast initial load and smaller chunks
const LandingPage = lazy(() =>
  import('./pages/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const OnboardingPage = lazy(() =>
  import('./pages/OnboardingPage').then((m) => ({ default: m.OnboardingPage }))
);
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const MyProjectsPage = lazy(() =>
  import('./pages/MyProjectsPage').then((m) => ({ default: m.MyProjectsPage }))
);
const ProjectHistoryPage = lazy(() =>
  import('./pages/ProjectHistoryPage').then((m) => ({
    default: m.ProjectHistoryPage,
  }))
);
const NewProjectAnalysisPage = lazy(() =>
  import('./pages/NewProjectAnalysisPage').then((m) => ({
    default: m.NewProjectAnalysisPage,
  }))
);
const ProjectWorkspacePage = lazy(() =>
  import('./pages/ProjectWorkspacePage').then((m) => ({
    default: m.ProjectWorkspacePage,
  }))
);
const AssumptionSimulatorPage = lazy(() =>
  import('./pages/AssumptionSimulatorPage').then((m) => ({
    default: m.AssumptionSimulatorPage,
  }))
);
const SkillMatchingPage = lazy(() =>
  import('./pages/SkillMatchingPage').then((m) => ({
    default: m.SkillMatchingPage,
  }))
);
const SmartQuestionsPage = lazy(() =>
  import('./pages/SmartQuestionsPage').then((m) => ({
    default: m.SmartQuestionsPage,
  }))
);
const ImpactAnalysisPage = lazy(() =>
  import('./pages/ImpactAnalysisPage').then((m) => ({
    default: m.ImpactAnalysisPage,
  }))
);
const BriefGeneratorPage = lazy(() =>
  import('./pages/BriefGeneratorPage').then((m) => ({
    default: m.BriefGeneratorPage,
  }))
);
const DeliverablesChecklistPage = lazy(() =>
  import('./pages/DeliverablesChecklistPage').then((m) => ({
    default: m.DeliverablesChecklistPage,
  }))
);
const ScopeChangeDetectorPage = lazy(() =>
  import('./pages/ScopeChangeDetectorPage').then((m) => ({
    default: m.ScopeChangeDetectorPage,
  }))
);
const ReadinessScorePage = lazy(() =>
  import('./pages/ReadinessScorePage').then((m) => ({
    default: m.ReadinessScorePage,
  }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

function RouteLoadingFallback() {
  return (
    <div className="flex min-h-[45vh] items-center justify-center p-8">
      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-navy-900 shadow-[var(--shadow-card)]">
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-teal-600 border-t-transparent"
          aria-hidden="true"
        />
        Loading BriefReady AI...
      </div>
    </div>
  );
}

/**
 * Root application component configuring global contexts, route guards,
 * lazy-loaded routes, and left-sidebar workspace navigation.
 */
export function App() {
  return (
    <AppProvider>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<RouteLoadingFallback />}>
            <Routes>
              {/* Public welcome / landing page */}
              <Route element={<RootLayout />}>
                <Route path="/" element={<LandingPage />} />
              </Route>

              {/* Authentication pages */}
              <Route element={<GuestRoute />}>
                <Route element={<AuthLayout />}>
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                </Route>
              </Route>

              {/* Protected onboarding flow */}
              <Route element={<ProtectedRoute />}>
                <Route path="/onboarding" element={<OnboardingPage />} />
              </Route>

              {/* Protected left-sidebar workspace */}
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
                    element={<SmartQuestionsPage />}
                  />
                  <Route
                    path="/tools/impact-analysis"
                    element={<ImpactAnalysisPage />}
                  />
                  <Route
                    path="/tools/brief-generator"
                    element={<BriefGeneratorPage />}
                  />
                  <Route
                    path="/tools/deliverables"
                    element={<DeliverablesChecklistPage />}
                  />
                  <Route
                    path="/tools/scope-change"
                    element={<ScopeChangeDetectorPage />}
                  />
                  <Route
                    path="/tools/readiness-score"
                    element={<ReadinessScorePage />}
                  />
                  <Route path="/projects" element={<MyProjectsPage />} />
                  <Route path="/history" element={<ProjectHistoryPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                </Route>
              </Route>

              {/* Fallback route */}
              <Route element={<RootLayout />}>
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </AppProvider>
  );
}

export default App;
