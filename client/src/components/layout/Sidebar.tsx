import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, BookOpen, BarChart3, Brain, Target,
  Lightbulb, FileText, Settings, ChevronLeft, ChevronRight,
  TrendingUp, LogOut, Shield,
} from 'lucide-react';
import { useAuthStore, useUIStore } from '@/store';
import { cn } from '@/lib/utils';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/journal', icon: BookOpen, label: 'Trade Journal' },
  { to: '/analytics', icon: BarChart3, label: 'Analytics' },
  { to: '/strategies', icon: TrendingUp, label: 'Strategies' },
  { to: '/psychology', icon: Brain, label: 'Psychology' },
  { to: '/ai-coach', icon: Lightbulb, label: 'AI Coach' },
  { to: '/goals', icon: Target, label: 'Goals' },
  { to: '/reports', icon: FileText, label: 'Reports' },
];

export const Sidebar: React.FC = () => {
  const { collapsed, toggleSidebar, sidebarMobileOpen, closeMobileSidebar } = {
    collapsed: useUIStore(s => s.sidebarCollapsed),
    toggleSidebar: useUIStore(s => s.toggleSidebar),
    sidebarMobileOpen: useUIStore(s => s.sidebarMobileOpen),
    closeMobileSidebar: useUIStore(s => s.closeMobileSidebar),
  };
  const { user, logout } = useAuthStore();
  const location = useLocation();

  return (
    <>
      {/* Mobile overlay */}
      {sidebarMobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 md:hidden"
          onClick={closeMobileSidebar}
        />
      )}

      <aside
        className={cn(
          'sidebar',
          collapsed && 'collapsed',
          sidebarMobileOpen && 'mobile-open'
        )}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b"
          style={{ borderColor: 'var(--border)' }}>
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ background: 'var(--gradient-accent)' }}
          >
            <TrendingUp size={16} color="#000" strokeWidth={2.5} />
          </div>
          {!collapsed && (
            <div className="overflow-hidden">
              <h1 className="font-bold text-[15px] gradient-text leading-tight">TradeIQ</h1>
              <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Trading Journal</p>
            </div>
          )}
        </div>

        {/* Nav Items */}
        <nav className="flex-1 py-4 overflow-y-auto">
          <div className="px-3 space-y-1">
            {navItems.map(({ to, icon: Icon, label }) => (
              <NavLink
                key={to}
                to={to}
                onClick={closeMobileSidebar}
                className={({ isActive }) => cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group relative',
                  isActive
                    ? 'text-white'
                    : 'hover:text-white'
                )}
                style={({ isActive }) => ({
                  color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                  background: isActive ? 'var(--accent-dim)' : 'transparent',
                })}
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      size={17}
                      style={{ color: isActive ? 'var(--accent)' : 'inherit', flexShrink: 0 }}
                    />
                    {!collapsed && <span className="truncate">{label}</span>}
                    {isActive && (
                      <div
                        className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-r-full"
                        style={{ background: 'var(--accent)' }}
                      />
                    )}
                    {collapsed && (
                      <div className="absolute left-full ml-3 px-2 py-1 rounded-md text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50"
                        style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}>
                        {label}
                      </div>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </div>

          {/* Admin link */}
          {(user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN') && (
            <div className="px-3 mt-4 pt-4" style={{ borderTop: '1px solid var(--border)' }}>
              <NavLink
                to="/admin"
                className={({ isActive }) => cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all',
                  isActive ? 'text-white' : ''
                )}
                style={({ isActive }) => ({
                  color: isActive ? 'var(--warning)' : 'var(--text-secondary)',
                  background: isActive ? 'var(--warning-dim)' : 'transparent',
                })}
              >
                <Shield size={17} style={{ flexShrink: 0 }} />
                {!collapsed && <span>Admin Panel</span>}
              </NavLink>
            </div>
          )}
        </nav>

        {/* Bottom section */}
        <div className="border-t p-3 space-y-1" style={{ borderColor: 'var(--border)' }}>
          <NavLink
            to="/settings"
            className={({ isActive }) => cn(
              'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all'
            )}
            style={{ color: 'var(--text-secondary)' }}
          >
            <Settings size={17} style={{ flexShrink: 0 }} />
            {!collapsed && <span>Settings</span>}
          </NavLink>

          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all"
            style={{ color: 'var(--text-secondary)', background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}
            onMouseEnter={e => { e.currentTarget.style.color = 'var(--loss)'; e.currentTarget.style.background = 'var(--loss-dim)'; }}
            onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-secondary)'; e.currentTarget.style.background = 'transparent'; }}
          >
            <LogOut size={17} style={{ flexShrink: 0 }} />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>

        {/* Collapse Toggle */}
        <button
          onClick={toggleSidebar}
          className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full items-center justify-center transition-all hover:scale-110"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}
        >
          {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
        </button>
      </aside>
    </>
  );
};
