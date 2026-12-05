import { Component, Suspense, lazy } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PreferencesProvider } from './hooks/usePreferences.jsx';
import PublicLayout from './layouts/PublicLayout.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import ScrollToTop from './components/ScrollToTop.jsx';
import { Loader } from './components/Feedback.jsx';
import HomePage from './pages/public/HomePage.jsx';
import DivisionsPage from './pages/public/DivisionsPage.jsx';
import CyberPage from './pages/public/CyberPage.jsx';
import SpacePage from './pages/public/SpacePage.jsx';
import OceanPage from './pages/public/OceanPage.jsx';
import SourcesPage from './pages/public/SourcesPage.jsx';
import CoveragePage from './pages/public/CoveragePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

const OverviewPage = lazy(() => import('./pages/dashboard/OverviewPage.jsx'));
const CyberDashboard = lazy(() => import('./modules/cyber/CyberDashboard.jsx'));
const SpaceDashboard = lazy(() => import('./modules/space/SpaceDashboard.jsx'));
const OceanDashboard = lazy(() => import('./modules/ocean/OceanDashboard.jsx'));
const ApiMonitorPage = lazy(() => import('./pages/dashboard/ApiMonitorPage.jsx'));
const AssistantPage = lazy(() => import('./pages/dashboard/AssistantPage.jsx'));
const SettingsPage = lazy(() => import('./pages/dashboard/SettingsPage.jsx'));

function Lazy({ children }) {
  return <Suspense fallback={<Loader label="Loading module…" />}>{children}</Suspense>;
}

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="not-found">
          <h1>Something went wrong</h1>
          <p className="muted">A module failed to render. Reload the page to recover.</p>
          <button
            type="button"
            className="btn btn--primary"
            style={{ marginTop: '1rem' }}
            onClick={() => window.location.reload()}
          >
            Reload NEXORA
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <PreferencesProvider>
      <HashRouter>
        <ScrollToTop />
        <AppErrorBoundary>
          <Routes>
            <Route element={<PublicLayout />}>
              <Route index element={<HomePage />} />
              <Route path="cyber" element={<CyberPage />} />
              <Route path="space" element={<SpacePage />} />
              <Route path="ocean" element={<OceanPage />} />
              <Route path="divisions" element={<DivisionsPage />} />
              <Route path="coverage" element={<CoveragePage />} />
              <Route path="sources" element={<SourcesPage />} />
              <Route path="about" element={<Navigate to="/" replace />} />
            </Route>
            <Route path="dashboard" element={<DashboardLayout />}>
              <Route index element={<Lazy><OverviewPage /></Lazy>} />
              <Route path="cyber" element={<Lazy><CyberDashboard /></Lazy>} />
              <Route path="space" element={<Lazy><SpaceDashboard /></Lazy>} />
              <Route path="ocean" element={<Lazy><OceanDashboard /></Lazy>} />
              <Route path="assistant" element={<Lazy><AssistantPage /></Lazy>} />
              <Route path="monitor" element={<Lazy><ApiMonitorPage /></Lazy>} />
              <Route path="settings" element={<Lazy><SettingsPage /></Lazy>} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AppErrorBoundary>
      </HashRouter>
    </PreferencesProvider>
  );
}
