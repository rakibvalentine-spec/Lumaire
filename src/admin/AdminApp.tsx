import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { AdminAuthProvider, useAdminAuth } from './AdminAuthContext';
import { AdminLayout } from './components/AdminLayout';
import { AccountSettingsPage } from './pages/AccountSettingsPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { BookingsPage } from './pages/BookingsPage';
import { CalendarPage } from './pages/CalendarPage';
import { DashboardPage } from './pages/DashboardPage';
import { GalleryPage } from './pages/GalleryPage';
import { ReviewsPage } from './pages/ReviewsPage';
import { ServicesPage } from './pages/ServicesPage';
import { SettingsPage } from './pages/SettingsPage';
import { SubscribersPage } from './pages/SubscribersPage';
import { TeamPage } from './pages/TeamPage';
import { ToastProvider } from './ToastContext';

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, loading } = useAdminAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F5F6] flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#111111]" />
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }

  return <>{children}</>;
}

export default function AdminApp() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AdminAuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route
                path="/admin"
                element={
                  <RequireAdmin>
                    <AdminLayout />
                  </RequireAdmin>
                }
              >
                <Route index element={<DashboardPage />} />
                <Route path="bookings" element={<BookingsPage />} />
                <Route path="calendar" element={<CalendarPage />} />
                <Route path="services" element={<ServicesPage />} />
                <Route path="team" element={<TeamPage />} />
                <Route path="gallery" element={<GalleryPage />} />
                <Route path="reviews" element={<ReviewsPage />} />
                <Route path="subscribers" element={<SubscribersPage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="account" element={<AccountSettingsPage />} />
              </Route>
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Routes>
          </BrowserRouter>
        </AdminAuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
