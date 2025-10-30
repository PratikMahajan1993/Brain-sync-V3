import React from 'react';
import { Header } from './Header';
import { Sidebar, type SidebarItem } from './Sidebar';

interface PageLayoutProps {
  sidebarItems?: SidebarItem[];
  headerTitle?: string;
  headerActions?: React.ReactNode;
  showProjectSelector?: boolean;
  children: React.ReactNode;
}

export const PageLayout: React.FC<PageLayoutProps> = ({
  sidebarItems = [],
  headerTitle,
  headerActions,
  showProjectSelector = false,
  children,
}) => {
  return (
    <div className="flex h-screen text-text" style={{
      background: 'radial-gradient(1200px 800px at 20% -10%, rgba(37,99,235,0.12) 0%, transparent 60%), radial-gradient(1000px 700px at 120% 20%, rgba(59,130,246,0.10) 0%, transparent 60%), var(--bg)'
    }}>
      {sidebarItems.length > 0 && <Sidebar items={sidebarItems} />}

      <div className="flex-1 flex flex-col overflow-hidden">
        {(headerTitle || headerActions || showProjectSelector) && (
          <Header title={headerTitle} actions={headerActions} showProjectSelector={showProjectSelector} />
        )}

        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

