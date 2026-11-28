import React, { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Grid3X3,
  Boxes,
  LineChart,
  Users,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '@/features/auth/auth-context';
import { BrandLogo } from '@/components/shared/brand-logo';
import { cn } from '@/lib/utils';
import { ApplicationRole } from '@/types/api';

interface NavItem {
  name: string;
  href: string;
  icon: React.ElementType;
  roles: ApplicationRole[];
}

const NAVIGATION_ITEMS: NavItem[] = [
  {
    name: 'Overview',
    href: '/dashboard',
    icon: LayoutDashboard,
    roles: ['Admin', 'Auditor', 'Technician'],
  },
  {
    name: 'Warehouse',
    href: '/warehouse',
    icon: Grid3X3,
    roles: ['Admin', 'Auditor', 'Technician'],
  },
  {
    name: 'Inventory',
    href: '/inventory',
    icon: Boxes,
    roles: ['Admin', 'Auditor', 'Technician'],
  },
  {
    name: 'Analytics',
    href: '/analytics',
    icon: LineChart,
    roles: ['Admin', 'Auditor'],
  },
  {
    name: 'User Management',
    href: '/users',
    icon: Users,
    roles: ['Admin'],
  },
];

export const AppShell: React.FC = () => {
  const { user, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const filteredNavItems = NAVIGATION_ITEMS.filter(
    (item) => role && item.roles.includes(role)
  );

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  // Resolve current page title
  const currentNav = NAVIGATION_ITEMS.find(
    (item) => location.pathname === item.href || location.pathname.startsWith(`${item.href}/`)
  );
  const pageTitle = currentNav?.name || 'Overview';

  return (
    <div className="min-h-screen bg-canvas flex flex-col md:flex-row">
      {/* =================================================================== */}
      {/* Desktop Sidebar (Charcoal #111417)                                 */}
      {/* =================================================================== */}
      <aside className="hidden md:flex flex-col w-60 bg-charcoal border-r border-charcoal-800 text-white shrink-0">
        {/* Brand Header */}
        <div className="h-16 flex items-center px-6 border-b border-charcoal-800">
          <BrandLogo size="md" theme="dark" />
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-3 py-6 space-y-1 overflow-y-auto">
          <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-charcoal-400">
            Platform
          </div>
          {filteredNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.href || location.pathname.startsWith(`${item.href}/`);
            return (
              <NavLink
                key={item.name}
                to={item.href}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors select-none',
                  isActive
                    ? 'bg-charcoal-800 text-white font-semibold'
                    : 'text-charcoal-300 hover:text-white hover:bg-charcoal-800/60'
                )}
              >
                <Icon className={cn('w-4 h-4 shrink-0', isActive ? 'text-white' : 'text-charcoal-400')} />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* User Identity & Logout Action */}
        <div className="p-4 border-t border-charcoal-800 bg-charcoal-950/40">
          <div className="flex items-center justify-between">
            <div className="flex flex-col min-w-0 pr-2">
              <span className="text-sm font-medium text-white truncate">
                {user?.username}
              </span>
              <span className="text-xs text-charcoal-400 flex items-center gap-1 mt-0.5">
                <ShieldCheck className="w-3 h-3 text-navy-400 shrink-0" />
                <span className="truncate">{user?.role}</span>
              </span>
            </div>
            <button
              onClick={handleLogout}
              title="Sign out"
              className="p-1.5 rounded-md text-charcoal-400 hover:text-white hover:bg-charcoal-800 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* =================================================================== */}
      {/* Mobile Top Navigation & Drawer                                      */}
      {/* =================================================================== */}
      <header className="md:hidden flex items-center justify-between px-4 h-16 bg-charcoal border-b border-charcoal-800 text-white">
        <BrandLogo size="sm" theme="dark" />
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-md text-charcoal-300 hover:text-white hover:bg-charcoal-800 transition-colors"
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-x-0 top-16 bottom-0 z-50 bg-charcoal/95 backdrop-blur-sm p-4 flex flex-col justify-between">
          <nav className="space-y-1">
            {filteredNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.href;
              return (
                <NavLink
                  key={item.name}
                  to={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    'flex items-center gap-3 px-4 py-3 rounded-md text-base font-medium transition-colors',
                    isActive
                      ? 'bg-charcoal-800 text-white font-semibold'
                      : 'text-charcoal-300 hover:text-white hover:bg-charcoal-800/60'
                  )}
                >
                  <Icon className="w-5 h-5 text-charcoal-400" />
                  <span>{item.name}</span>
                </NavLink>
              );
            })}
          </nav>
          <div className="pt-4 border-t border-charcoal-800 flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-sm font-medium text-white">{user?.username}</span>
              <span className="text-xs text-charcoal-400">{user?.role}</span>
            </div>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                handleLogout();
              }}
              className="flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:bg-charcoal-800 rounded-md"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* Main Layout Area                                                   */}
      {/* =================================================================== */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-16 bg-surface border-b border-border px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-sm text-text-secondary">
            <span className="font-medium">Platform</span>
            <ChevronRight className="w-4 h-4 text-charcoal-300" />
            <span className="font-semibold text-charcoal">{pageTitle}</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-canvas border border-border text-xs font-medium text-charcoal">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>{user?.username} ({user?.role})</span>
            </div>
            <button
              onClick={handleLogout}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-text-secondary hover:text-charcoal hover:bg-canvas border border-border transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </header>

        {/* Page Content Canvas */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
