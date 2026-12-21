import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ToastProvider } from './components/Toast';
import { AppProvider } from './context/AppContext';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Login } from './pages/Login';

const Dashboard = lazy(() =>
  import('./pages/Dashboard').then((m) => ({ default: m.Dashboard }))
);
const Seats = lazy(() => import('./pages/Seats').then((m) => ({ default: m.Seats })));
const Guests = lazy(() => import('./pages/Guests').then((m) => ({ default: m.Guests })));
const Tickets = lazy(() =>
  import('./pages/Tickets').then((m) => ({ default: m.Tickets }))
);
const Cards = lazy(() =>
  import('./pages/Cards').then((m) => ({ default: m.Cards }))
);
const Checklist = lazy(() =>
  import('./pages/Checklist').then((m) => ({ default: m.Checklist }))
);
const Notes = lazy(() => import('./pages/Notes').then((m) => ({ default: m.Notes })));
const Settings = lazy(() =>
  import('./pages/Settings').then((m) => ({ default: m.Settings }))
);

function PageFallback() {
  return (
    <div className="card" style={{ padding: '1.25rem' }}>
      <p className="page-sub" style={{ margin: 0 }}>
        Loading…
      </p>
    </div>
  );
}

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
                    <Route
                      index
                      element={
                        <Suspense fallback={<PageFallback />}>
                          <Dashboard />
                        </Suspense>
                      }
                    />
                    <Route
                      path="seats"
                      element={
                        <Suspense fallback={<PageFallback />}>
                          <Seats />
                        </Suspense>
                      }
                    />
                    <Route
                      path="guests"
                      element={
                        <Suspense fallback={<PageFallback />}>
                          <Guests />
                        </Suspense>
                      }
                    />
                    <Route
                      path="tickets"
                      element={
                        <Suspense fallback={<PageFallback />}>
                          <Tickets />
                        </Suspense>
                      }
                    />
                    <Route
                      path="cards"
                      element={
                        <Suspense fallback={<PageFallback />}>
                          <Cards />
                        </Suspense>
                      }
                    />
                    <Route
                      path="checklist"
                      element={
                        <Suspense fallback={<PageFallback />}>
                          <Checklist />
                        </Suspense>
                      }
                    />
                    <Route
                      path="notes"
                      element={
                        <Suspense fallback={<PageFallback />}>
                          <Notes />
                        </Suspense>
                      }
                    />
                    <Route
                      path="about"
                      element={
                        <Suspense fallback={<PageFallback />}>
                          <Settings />
                        </Suspense>
                      }
                    />
                    <Route path="settings" element={<Navigate to="/about" replace />} />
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
