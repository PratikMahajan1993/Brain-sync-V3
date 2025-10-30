import { clsx } from 'clsx';
import React, { useEffect } from 'react';
import { useAuthV2 } from '../../stores/useAuthV2';
import { useProjectsV2 } from '../../stores/useProjectsV2';
import { Select } from '../ui/Select';

interface HeaderProps {
  title?: string;
  actions?: React.ReactNode;
  className?: string;
  showProjectSelector?: boolean;
}

export const Header: React.FC<HeaderProps> = ({ title, actions, className, showProjectSelector = false }) => {
  const { user } = useAuthV2();
  const { projects, currentProject, setCurrentProject, loadProjects } = useProjectsV2();

  // Load projects on mount if user is signed in
  useEffect(() => {
    if (user && projects.length === 0) {
      loadProjects(user.id);
    }
  }, [user, projects.length, loadProjects]);

  return (
    <header className={clsx('h-16 border-b border-border/50 bg-gradient-to-r from-bg via-bg to-bg/95 backdrop-blur-xl flex items-center justify-between px-6 text-text', className)}>
      <div className="flex items-center space-x-4">
        {title && <h2 className="text-lg font-semibold">{title}</h2>}

        {showProjectSelector && projects.length > 0 && (
          <Select
            value={currentProject?.id || ''}
            onChange={(e) => {
              const project = projects.find(p => p.id === e.target.value);
              setCurrentProject(project || null);
            }}
            options={[
              { value: '', label: 'Select Project' },
              ...projects.map(p => ({ value: p.id, label: p.name }))
            ]}
            className="min-w-[200px]"
          />
        )}
      </div>

      {actions && <div className="flex items-center space-x-2">{actions}</div>}
    </header>
  );
};

