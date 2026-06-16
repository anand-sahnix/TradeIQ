import React from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { useUIStore } from '@/store';
import { cn } from '@/lib/utils';

interface AppLayoutProps {
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const collapsed = useUIStore(s => s.sidebarCollapsed);

  return (
    <div className="app-layout">
      <Sidebar />
      <div className={cn('main-content', collapsed && 'sidebar-collapsed')}>
        <Header />
        <main className="page-container">
          {children}
        </main>
      </div>
    </div>
  );
};
