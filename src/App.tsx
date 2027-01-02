import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import CursorSpark from './components/CursorSpark';
import Home from './components/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import Admin from './pages/Admin';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';

function ProtectedDashboard() {
  const { isLoggedIn, isAdmin, loading } = useAuth();
  // DEV-only preview so the redesigned dashboard can be viewed without a live session.
  // `import.meta.env.DEV` is statically false in prod → this branch is tree-shaken out.
  if (import.meta.env.DEV && !isLoggedIn) return <Dashboard />;
  if (loading) return null;
  if (!isLoggedIn) return <Navigate to="/login" replace />;
  if (isAdmin) return <Navigate to="/admin" replace />;
  return <Dashboard />;
}

function ProtectedAdmin() {
  const { isAdmin, loading } = useAuth();
  if (import.meta.env.DEV && !isAdmin) return <Admin />;   // DEV-only preview (see above)
  if (loading) return null;
  if (!isAdmin) return <Navigate to="/dashboard" replace />;
  return <Admin />;
}

function AppRoutes() {
  return (
    <>
      <CursorSpark />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/dashboard" element={<ProtectedDashboard />} />
        <Route path="/admin" element={<ProtectedAdmin />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
