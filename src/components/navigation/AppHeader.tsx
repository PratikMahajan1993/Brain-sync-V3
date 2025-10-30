import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useProject } from '../../contexts/ProjectContext';
import { useNavigation } from '../../contexts/NavigationContext';
import { QnABootstrapTestModal } from '../test/QnABootstrapTestModal';
import { Button } from '../ui/Button';

interface AppHeaderProps {
  onBackToProjects?: () => void;
  onLogout?: () => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  onBackToProjects,
  onLogout
}) => {
  const { user } = useAuth();
  const { currentProject } = useProject();
  const { navigateToRAGTest } = useNavigation();
  const [showTestModal, setShowTestModal] = useState(false);

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between">
        {/* Left side - Project info and back button */}
        <div className="flex items-center space-x-4">
          {onBackToProjects && (
            <Button
              variant="outline"
              size="sm"
              onClick={onBackToProjects}
              className="flex items-center space-x-2"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              <span>Back to Projects</span>
            </Button>
          )}

          {currentProject && (
            <div className="flex items-center space-x-3">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <div>
                <h1 className="text-lg font-semibold text-gray-900">{currentProject.name}</h1>
                <p className="text-sm text-gray-500">{currentProject.description}</p>
              </div>
            </div>
          )}
        </div>

        {/* Right side - User info and logout */}
        <div className="flex items-center space-x-4">
          {/* Test Button - Only show in development */}
          {process.env.NODE_ENV === 'development' && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowTestModal(true)}
                className="flex items-center space-x-2 text-orange-600 border-orange-200 hover:bg-orange-50"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <span>Test Q&A</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={navigateToRAGTest}
                className="flex items-center space-x-2 text-purple-600 border-purple-200 hover:bg-purple-50"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                <span>RAG Test</span>
              </Button>
            </>
          )}

          {user && (
            <div className="flex items-center space-x-3">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">
                  {user.email?.split('@')[0] || 'User'}
                </p>
                <p className="text-xs text-gray-500">{user.email}</p>
              </div>
              <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                <span className="text-sm font-medium text-white">
                  {user.email?.charAt(0).toUpperCase() || 'U'}
                </span>
              </div>
            </div>
          )}

          {onLogout && (
            <Button
              variant="outline"
              size="sm"
              onClick={onLogout}
              className="text-gray-600 hover:text-gray-900"
            >
              Logout
            </Button>
          )}
        </div>
      </div>

      {/* Test Modal */}
      <QnABootstrapTestModal
        isOpen={showTestModal}
        onClose={() => setShowTestModal(false)}
      />
    </header>
  );
};
