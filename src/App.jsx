// App.jsx: Root router, SetupNeeded guard, ErrorBoundary, AppProvider, Navbar, and Footer.
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import SetupNeeded from './components/SetupNeeded.jsx';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AdminRoute from './components/AdminRoute.jsx';
import Landing from './pages/Landing.jsx';
import AppHome from './pages/AppHome.jsx';
import Report from './pages/Report.jsx';
import IssueDetail from './pages/IssueDetail.jsx';
import JoinExpert from './pages/JoinExpert.jsx';
import ExpertDashboard from './pages/ExpertDashboard.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import Forgot from './pages/Forgot.jsx';
import Reset from './pages/Reset.jsx';
import Admin from './pages/Admin.jsx';
import NotFound from './pages/NotFound.jsx';
import { AppProvider, useApp } from './context/AppContext.jsx';
import { isSupabaseConfigured } from './lib/supabaseClient.js';

function AppShell() {
  const { t } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FC] text-[#0B1B33]">
      <Navbar />

      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/app" element={<AppHome />} />
          <Route
            path="/report"
            element={
              <ProtectedRoute>
                <Report />
              </ProtectedRoute>
            }
          />
          <Route path="/issue/:id" element={<IssueDetail />} />
          <Route
            path="/join-expert"
            element={
              <ProtectedRoute>
                <JoinExpert />
              </ProtectedRoute>
            }
          />
          <Route
            path="/expert"
            element={
              <ProtectedRoute>
                <ExpertDashboard />
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgot" element={<Forgot />} />
          <Route path="/reset" element={<Reset />} />
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <Admin />
              </AdminRoute>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <footer className="border-t border-[#DCE4F0] bg-white py-5 px-4 sm:px-6 text-center text-xs text-[#4A5B78]">
        {t.footerText}
      </footer>
    </div>
  );
}

export default function App() {
  if (!isSupabaseConfigured) {
    return (
      <ErrorBoundary>
        <SetupNeeded />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}
