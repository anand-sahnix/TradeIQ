import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';

import { ProtectedRoute, PublicRoute } from '@/components/ProtectedRoute';
import { AppLayout } from '@/components/layout/AppLayout';

// Lazy-loaded pages for code splitting
const Login = React.lazy(() => import('@/pages/Login'));
const Register = React.lazy(() => import('@/pages/Register'));
const Dashboard = React.lazy(() => import('@/pages/Dashboard'));
const Journal = React.lazy(() => import('@/pages/Journal'));
const TradeForm = React.lazy(() => import('@/pages/TradeForm'));
const Analytics = React.lazy(() => import('@/pages/Analytics'));
const Strategies = React.lazy(() => import('@/pages/Strategies'));
const Psychology = React.lazy(() => import('@/pages/Psychology'));
const AICoach = React.lazy(() => import('@/pages/AICoach'));
const Goals = React.lazy(() => import('@/pages/Goals'));
const Settings = React.lazy(() => import('@/pages/Settings'));
const Reports = React.lazy(() => import('@/pages/Reports'));

// Simple fallback loader
const PageLoader = () => (
  <div className="flex items-center justify-center min-h-screen" style={{ background: 'var(--bg-base)' }}>
    <div className="text-center">
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-3"
        style={{ background: 'var(--gradient-accent)' }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="22 7 13.5 15.5 8.5 10.5 2 17"></polyline>
          <polyline points="16 7 22 7 22 13"></polyline>
        </svg>
      </div>
      <p className="text-sm animate-pulse" style={{ color: 'var(--text-muted)' }}>Loading TradeIQ...</p>
    </div>
  </div>
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000, // 1 minute
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Root redirect */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />

            {/* Public routes */}
            <Route element={<PublicRoute />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
            </Route>

            {/* Protected routes — wrapped in AppLayout */}
            <Route element={<ProtectedRoute />}>
              <Route
                path="/dashboard"
                element={<AppLayout><Dashboard /></AppLayout>}
              />
              <Route
                path="/journal"
                element={<AppLayout><Journal /></AppLayout>}
              />
              <Route
                path="/journal/new"
                element={<AppLayout><TradeForm /></AppLayout>}
              />
              <Route
                path="/journal/:id/edit"
                element={<AppLayout><TradeForm /></AppLayout>}
              />
              <Route
                path="/analytics"
                element={<AppLayout><Analytics /></AppLayout>}
              />
              <Route
                path="/strategies"
                element={<AppLayout><Strategies /></AppLayout>}
              />
              <Route
                path="/psychology"
                element={<AppLayout><Psychology /></AppLayout>}
              />
              <Route
                path="/ai-coach"
                element={<AppLayout><AICoach /></AppLayout>}
              />
              <Route
                path="/goals"
                element={<AppLayout><Goals /></AppLayout>}
              />
              <Route
                path="/reports"
                element={<AppLayout><Reports /></AppLayout>}
              />
              <Route
                path="/settings"
                element={<AppLayout><Settings /></AppLayout>}
              />
            </Route>

            {/* 404 */}
            <Route
              path="*"
              element={
                <div className="min-h-screen flex flex-col items-center justify-center" style={{ background: 'var(--bg-base)' }}>
                  <h1 className="text-6xl font-bold gradient-text mb-4">404</h1>
                  <p className="text-lg mb-6" style={{ color: 'var(--text-secondary)' }}>Page not found</p>
                  <a href="/dashboard" className="btn btn-primary">Go to Dashboard</a>
                </div>
              }
            />
          </Routes>
        </Suspense>

        {/* Global toast notifications */}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              background: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-strong)',
              borderRadius: '10px',
              fontFamily: 'var(--font-sans)',
              fontSize: '14px',
              boxShadow: 'var(--shadow-md)',
            },
            success: {
              iconTheme: { primary: '#00d4aa', secondary: '#000' },
            },
            error: {
              iconTheme: { primary: '#ff5252', secondary: '#fff' },
            },
          }}
        />
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
