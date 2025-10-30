import React from 'react';

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ title, description, action, icon }) => (
  <div className="text-center py-12 text-textMuted">
    {icon && <div className="mb-4 flex justify-center">{icon}</div>}
    <h2 className="text-xl font-semibold text-text mb-2">{title}</h2>
    {description && <p className="mb-4">{description}</p>}
    {action}
  </div>
);


