import { clsx } from 'clsx';
import React from 'react';
import { Link, useLocation } from 'react-router-dom';

export interface SidebarItem {
  path: string;
  label: string;
  icon?: React.ReactNode;
}

interface SidebarProps {
  items: SidebarItem[];
  className?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({ items, className }) => {
  const location = useLocation();

  return (
    <aside className={clsx('w-64 text-text flex flex-col bg-gradient-to-b from-bg via-bg to-bg/95 backdrop-blur-xl', className)}>
      <div className="p-6 border-b border-border/50">
        <h1 className="text-xl font-bold">Brain Sync</h1>
        <p className="text-sm text-textMuted mt-1">Desktop App</p>
      </div>

      <nav className="flex-1 p-4 space-y-2">
        {items.map((item) => {
          const isActive = location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
          return (
            <Link
              key={item.path}
              to={item.path}
              className={clsx(
                'flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors border',
                isActive
                  ? 'bg-gradient-to-br from-brand-600/20 to-brand-500/20 border-brand-500/50 shadow-md'
                  : 'text-text hover:bg-surface/70 border-border'
              )}
            >
              {item.icon && <span className="w-5 h-5">{item.icon}</span>}
              <span className="font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
};

