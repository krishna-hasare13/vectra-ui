import { createBrowserRouter, Navigate } from 'react-router-dom';
import { LoginPage } from '@/features/auth/login-page';
import { AppShell } from '@/components/layout/app-shell';
import { ProtectedRoute } from '@/components/layout/protected-route';
import { DashboardPage } from '@/features/dashboard/dashboard-page';
import { WarehousePage } from '@/features/warehouse/warehouse-page';
import { InventoryPage } from '@/features/inventory/inventory-page';
import { AnalyticsPage } from '@/features/analytics/analytics-page';
import { UsersPage } from '@/features/users/users-page';
import { UnauthorizedPage } from '@/components/shared/unauthorized-page';
import { NotFoundPage } from '@/components/shared/not-found-page';

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <Navigate to="/dashboard" replace />,
      },
      {
        path: 'dashboard',
        element: (
          <ProtectedRoute allowedRoles={['Admin', 'Auditor', 'Technician']}>
            <DashboardPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'warehouse',
        element: (
          <ProtectedRoute allowedRoles={['Admin', 'Auditor', 'Technician']}>
            <WarehousePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'inventory',
        element: (
          <ProtectedRoute allowedRoles={['Admin', 'Auditor', 'Technician']}>
            <InventoryPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'analytics',
        element: (
          <ProtectedRoute allowedRoles={['Admin', 'Auditor']}>
            <AnalyticsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'users',
        element: (
          <ProtectedRoute allowedRoles={['Admin']}>
            <UsersPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'unauthorized',
        element: <UnauthorizedPage />,
      },
    ],
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
]);
