import React, { useState } from 'react';
import { useProject } from '../../contexts/ProjectContext';
import type { ProjectMemberWithProfile } from '../../types/project';
import { AccountManagementPanel } from '../account/AccountManagementPanel';
import { ChatInterface } from '../chat/ChatInterface';
import { KnowledgeFilesManager } from '../knowledge/KnowledgeFilesManager';

interface PermissionBasedWorkspaceProps {
  currentUser: ProjectMemberWithProfile;
}

export const PermissionBasedWorkspace: React.FC<PermissionBasedWorkspaceProps> = ({
  currentUser
}) => {
  const { currentProject } = useProject();
  const [showAccountManagement, setShowAccountManagement] = useState(false);
  const [activePanel, setActivePanel] = useState<'canvas' | 'chat' | 'files'>('canvas');

  if (!currentProject) return null;

  const { permissions, role } = currentUser;
  const isOwner = role === 'owner';
  const isTeamMember = role === 'team_member';
  const isViewer = role === 'viewer';

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h1 className="text-2xl font-bold text-gray-900">{currentProject.name}</h1>
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${role === 'owner' ? 'bg-purple-100 text-purple-800' :
              role === 'team_member' ? 'bg-blue-100 text-blue-800' :
                'bg-gray-100 text-gray-800'
              }`}>
              {role ? role.replace('_', ' ').toUpperCase() : 'UNKNOWN'}
            </span>
          </div>

          <div className="flex items-center space-x-4">
            {/* Account Management Button */}
            <button
              onClick={() => setShowAccountManagement(true)}
              className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
              </svg>
              <span className="text-sm font-medium">Team</span>
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white border-b border-gray-200">
        <nav className="flex space-x-8 px-6">
          {/* Canvas Tab - Available to all */}
          <button
            onClick={() => setActivePanel('canvas')}
            className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${activePanel === 'canvas'
              ? 'border-blue-500 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
          >
            <div className="flex items-center">
              <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zM21 5a2 2 0 00-2-2h-4a2 2 0 00-2 2v12a4 4 0 004 4h4a2 2 0 002-2V5z" />
              </svg>
              Canvas
              {isViewer && <span className="ml-2 text-xs text-gray-500">(Read-only)</span>}
            </div>
          </button>

          {/* Chat Tab - Available to owners and team members */}
          {(isOwner || isTeamMember) && (
            <button
              onClick={() => setActivePanel('chat')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${activePanel === 'chat'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              <div className="flex items-center">
                <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                AI Chat
              </div>
            </button>
          )}

          {/* Knowledge Files Tab - Available to owners and team members */}
          {(isOwner || isTeamMember) && (
            <button
              onClick={() => setActivePanel('files')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${activePanel === 'files'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              <div className="flex items-center">
                <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Knowledge Files
                {isTeamMember && <span className="ml-2 text-xs text-gray-500">(View only)</span>}
              </div>
            </button>
          )}
        </nav>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex">
        {/* Left Sidebar - Canvas Tools */}
        {activePanel === 'canvas' && (
          <div className="w-64 bg-white border-r border-gray-200 p-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Canvas Tools</h3>
            <div className="space-y-2">
              {isViewer ? (
                <div className="text-sm text-gray-500">
                  <p>• View-only mode</p>
                  <p>• Zoom and pan</p>
                  <p>• No editing allowed</p>
                </div>
              ) : (
                <div className="text-sm text-gray-600">
                  <p>• Draw and edit</p>
                  <p>• Add shapes and text</p>
                  <p>• Collaborate in real-time</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Main Panel */}
        <div className="flex-1 p-6">
          {activePanel === 'canvas' && (
            <CanvasPanel
              isViewer={isViewer}
              permissions={permissions}
            />
          )}

          {activePanel === 'chat' && (isOwner || isTeamMember) && permissions && (
            <div className="h-full">
              <ChatInterface userPermissions={{
                canChatWithAI: permissions.canChatWithAI,
                permissions: {
                  ai_specialists: permissions.permissions.ai_specialists,
                  chat: permissions.permissions.chat
                }
              }} />
            </div>
          )}


          {activePanel === 'files' && (isOwner || isTeamMember) && (
            <KnowledgeFilesManager
              isOwner={isOwner}
              permissions={permissions}
            />
          )}
        </div>
      </div>

      {/* Account Management Modal */}
      {showAccountManagement && (
        <AccountManagementPanel
          isOpen={showAccountManagement}
          onClose={() => setShowAccountManagement(false)}
        />
      )}
    </div>
  );
};

// Canvas Panel Component
const CanvasPanel: React.FC<{
  isViewer: boolean;
  permissions: any;
}> = ({ isViewer }) => {
  return (
    <div className="h-full bg-white rounded-lg border border-gray-200 flex items-center justify-center">
      <div className="text-center">
        <div className="mx-auto h-20 w-20 bg-gradient-to-r from-blue-600 to-purple-600 rounded-3xl flex items-center justify-center mb-6 shadow-xl">
          <svg className="h-10 w-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zM21 5a2 2 0 00-2-2h-4a2 2 0 00-2 2v12a4 4 0 004 4h4a2 2 0 002-2V5z" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          {isViewer ? 'Canvas View' : 'Infinite Canvas'}
        </h2>
        <p className="text-gray-600 mb-4">
          {isViewer
            ? 'You can view and zoom the canvas, but cannot make edits.'
            : 'Collaborative infinite canvas coming soon!'
          }
        </p>
        {isViewer && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 max-w-md mx-auto">
            <p className="text-sm text-yellow-800">
              <strong>Viewer Mode:</strong> You have read-only access to this project's canvas.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};


