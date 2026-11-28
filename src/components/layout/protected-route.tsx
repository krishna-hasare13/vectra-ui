import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/features/auth/auth-context';
import { ApplicationRole } from '@/types/api';
import { BrandLogo } from '@/components/shared/brand-logo';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: ApplicationRole[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
}) => {
  const { user, role, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-canvas flex flex-col items-center justify-center gap-4">
        <BrandLogo size="lg" theme="light" />
        <div className="flex items-center gap-2 text-text-secondary text-sm font-medium mt-2">
          <div className="w-2 h-2 rounded-full bg-navy animate-pulse" />
          <span>Initializing workspace...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && role && !allowedRoles.includes(role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
};
