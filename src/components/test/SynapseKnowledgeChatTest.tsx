import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { BootstrapSessionService } from '../../services/BootstrapSessionService';
import { SynapseKnowledgeChatModal } from '../synapse/SynapseKnowledgeChatModal';

/**
 * Standalone test page for Synapse Knowledge Chat Modal
 *
 * This component is for testing the modal independently before integration.
 * It provides mock bootstrap session data to simulate Steps 1 & 2 completion.
 */
export const SynapseKnowledgeChatTest: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isCreatingSession, setIsCreatingSession] = useState(false);

  // Mock project data (simulating completed Steps 1 & 2)
  const mockProjectData = {
    name: 'Test Project',
    missionStatement: 'A test project to demonstrate the Synapse Knowledge Chat functionality',
    goals: [
      'Test file upload and template extraction',
      'Verify content refinement workflow',
      'Ensure proper database integration'
    ]
  };

  const handleComplete = (templates: any[]) => {
    console.log('Modal completed with templates:', templates);
    alert(`Completed! Generated ${templates.length} knowledge file templates.`);
    setIsModalOpen(false);
  };

  const openModalWithRealSession = async () => {
    if (!user) {
      alert('You must be signed in to create a bootstrap session.');
      return;
    }
    setIsCreatingSession(true);
    try {
      // Create a real bootstrap session so session_id is a valid UUID and passes RLS
      const session = await BootstrapSessionService.createSession(user.id, 'Synapse Chat Test Session');
      setSessionId(session.id);
      setIsModalOpen(true);
    } catch (e) {
      console.error('Failed to create test bootstrap session:', e);
      alert('Failed to create a test session. Please try again.');
    } finally {
      setIsCreatingSession(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <div className="mb-4 flex items-center justify-between">
            <h1 className="text-2xl font-bold text-gray-900">Synapse Knowledge Chat Test</h1>
            <button
              onClick={() => navigate('/')}
              className="px-3 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
              ← Back to Workspace
            </button>
          </div>

          <p className="text-gray-600 mb-4">
            This is a standalone test page for the Synapse Knowledge Chat Modal.
            Click the button below to open the modal and test the workflow.
          </p>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
            <h2 className="text-sm font-semibold text-blue-900 mb-2">Test Instructions:</h2>
            <ol className="list-decimal list-inside text-sm text-blue-800 space-y-1">
              <li>Click "Open Modal" to start the test</li>
              <li>Try chatting with the bot about your project knowledge</li>
              <li>Upload some .txt or .md files (max 10 files)</li>
              <li>Watch templates get extracted and displayed</li>
              <li>Click "Done" to proceed to content refinement</li>
              <li>Review and accept the refined content for each file</li>
              <li>Check the browser console and Supabase database for results</li>
            </ol>
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
            <h2 className="text-sm font-semibold text-yellow-900 mb-2">Mock Session Data:</h2>
            <div className="text-sm text-yellow-800 space-y-1">
              <p><strong>Session ID:</strong> {sessionId || '(will be created on open)'}</p>
              <p><strong>Project Name:</strong> {mockProjectData.name}</p>
              <p><strong>Mission:</strong> {mockProjectData.missionStatement}</p>
            </div>
          </div>

          <button
            onClick={openModalWithRealSession}
            disabled={isCreatingSession}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50"
          >
            {isCreatingSession ? 'Creating Session...' : 'Open Synapse Knowledge Chat Modal'}
          </button>
        </div>

        {/* Modal */}
        <SynapseKnowledgeChatModal
          open={isModalOpen}
          sessionId={sessionId || ''}
          projectData={mockProjectData}
          onComplete={handleComplete}
          onClose={() => setIsModalOpen(false)}
        />
      </div>
    </div>
  );
};

