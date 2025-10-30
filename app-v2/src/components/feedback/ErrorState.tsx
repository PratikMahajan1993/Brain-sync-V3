import React from 'react';

interface ErrorStateProps {
  message: string;
  action?: React.ReactNode;
}

export const ErrorState: React.FC<ErrorStateProps> = ({ message, action }) => (
  <div className="text-center py-8">
    <p className="text-danger font-medium">{message}</p>
    {action && <div className="mt-3">{action}</div>}
  </div>
);


