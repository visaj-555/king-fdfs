import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ToastProvider } from './components/Toast';
import { AppProvider } from './context/AppContext';
import { ThemeProvider } from './context/ThemeContext';
import { Checklist } from './pages/Checklist';
import { Dashboard } from './pages/Dashboard';
import { Notes } from './pages/Notes';
import { Seats } from './pages/Seats';
import { Settings } from './pages/Settings';
import { Tickets } from './pages/Tickets';

export default function App() {
  return (
    <ThemeProvider>
      <AppProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<Dashboard />} />
                <Route path="seats" element={<Seats />} />
                <Route path="tickets" element={<Tickets />} />
                <Route path="checklist" element={<Checklist />} />
                <Route path="notes" element={<Notes />} />
                <Route path="settings" element={<Settings />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </AppProvider>
    </ThemeProvider>
  );
}
