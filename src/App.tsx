import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ToastProvider } from './components/Toast';
import { AppProvider } from './context/AppContext';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Checklist } from './pages/Checklist';
import { Dashboard } from './pages/Dashboard';
import { Login } from './pages/Login';
import { Notes } from './pages/Notes';
import { Seats } from './pages/Seats';
import { Settings } from './pages/Settings';
import { Tickets } from './pages/Tickets';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppProvider>
          <ToastProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/login" element={<Login />} />
                <Route element={<ProtectedRoute />}>
                  <Route element={<Layout />}>
                    <Route index element={<Dashboard />} />
                    <Route path="seats" element={<Seats />} />
                    <Route path="tickets" element={<Tickets />} />
                    <Route path="checklist" element={<Checklist />} />
                    <Route path="notes" element={<Notes />} />
                    <Route path="settings" element={<Settings />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Route>
                </Route>
              </Routes>
            </BrowserRouter>
          </ToastProvider>
        </AppProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
