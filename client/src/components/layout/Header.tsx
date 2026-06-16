import React from 'react';
import { Menu, Bell, Plus, Search } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore, useUIStore } from '@/store';

const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/journal': 'Trade Journal',
  '/analytics': 'Analytics',
  '/strategies': 'Strategies',
  '/psychology': 'Psychology',
  '/ai-coach': 'AI Coach',
  '/goals': 'Goals & Challenges',
  '/reports': 'Reports',
  '/settings': 'Settings',
  '/admin': 'Admin Panel',
};

export const Header: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore(s => s.user);
  const toggleMobile = useUIStore(s => s.toggleMobileSidebar);
  const title = pageTitles[location.pathname] || 'TradeIQ';

  return (
    <header
      className="sticky top-0 z-30 flex items-center justify-between px-6 py-3"
      style={{
        background: 'rgba(10, 13, 20, 0.8)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--border)',
        height: '60px',
      }}
    >
      {/* Left */}
      <div className="flex items-center gap-3">
        <button
          onClick={toggleMobile}
          className="md:hidden p-2 rounded-lg transition-colors"
          style={{ color: 'var(--text-secondary)', background: 'transparent', border: 'none', cursor: 'pointer' }}
        >
          <Menu size={20} />
        </button>
        <div>
          <h2 className="font-semibold text-[15px]" style={{ color: 'var(--text-primary)' }}>{title}</h2>
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-2">
        {/* Quick Add Trade */}
        <button
          onClick={() => navigate('/journal/new')}
          className="btn btn-primary btn-sm hidden sm:flex"
        >
          <Plus size={14} />
          Add Trade
        </button>

        {/* Notifications */}
        <button
          className="btn btn-ghost btn-icon relative"
          style={{ color: 'var(--text-secondary)' }}
        >
          <Bell size={18} />
          <span
            className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
            style={{ background: 'var(--accent)' }}
          />
        </button>

        {/* Avatar */}
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold cursor-pointer"
          style={{ background: 'var(--gradient-accent)', color: '#000' }}
          onClick={() => navigate('/settings')}
        >
          {user?.name?.[0]?.toUpperCase() || 'T'}
        </div>
      </div>
    </header>
  );
};
