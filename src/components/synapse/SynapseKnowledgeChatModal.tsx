import React, { useEffect, useState } from 'react';
import { SynapseKnowledgeChatService } from '../../services/SynapseKnowledgeChatService';
import type { BootstrapKnowledgeFile } from '../../types/bootstrap';
import type {
  SynapseChatMessage,
  SynapseKnowledgeChatSession,
  UploadedRawFile
} from '../../types/synapse-knowledge-chat';
import { ContentRefinementScreen } from './knowledge-chat/ContentRefinementScreen';
import { ConversationScreen } from './knowledge-chat/ConversationScreen';

interface Props {
  open: boolean;
  sessionId: string;
  projectData: {
    name?: string;
    missionStatement?: string;
    goals?: string[];
  };
  onComplete?: (templates: BootstrapKnowledgeFile[]) => void;
  onClose: () => void;
}

export const SynapseKnowledgeChatModal: React.FC<Props> = ({
  open,
  sessionId,
  projectData,
  onComplete,
  onClose
}) => {
  const [chatSession, setChatSession] = useState<SynapseKnowledgeChatSession | null>(null);
  const [isInitializing, setIsInitializing] = useState(false);

  useEffect(() => {
    if (open && sessionId) {
      initializeSession();
    }
  }, [open, sessionId]);

  const initializeSession = async () => {
    setIsInitializing(true);
    try {
      const session = await SynapseKnowledgeChatService.initializeSession(sessionId);
      setChatSession(session);
    } catch (error) {
      console.error('Error initializing chat session:', error);
    } finally {
      setIsInitializing(false);
    }
  };

  const handleMessageSent = (message: SynapseChatMessage) => {
    setChatSession(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        conversationHistory: [...prev.conversationHistory, message]
      };
    });
  };

  const handleFileUploaded = (file: UploadedRawFile, template: BootstrapKnowledgeFile) => {
    setChatSession(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        uploadedFiles: [...prev.uploadedFiles, file],
        extractedTemplates: [...prev.extractedTemplates, template]
      };
    });
  };

  const handleProceedToRefinement = () => {
    if (!chatSession) return;
    setChatSession({
      ...chatSession,
      currentScreen: 'content-refinement',
      currentRefinementIndex: 0
    });
  };

  const handleTemplateComplete = (index: number, fileId: string) => {
    if (!chatSession) return;

    // Move to next template
    if (index < chatSession.extractedTemplates.length - 1) {
      setChatSession({
        ...chatSession,
        currentRefinementIndex: index + 1
      });
    }
  };

  const handleAllComplete = () => {
    if (!chatSession) return;
    onComplete?.(chatSession.extractedTemplates);
    onClose();
  };

  const handleBackToConversation = () => {
    if (!chatSession) return;
    setChatSession({
      ...chatSession,
      currentScreen: 'conversation'
    });
  };

  if (!open) return null;

  if (isInitializing || !chatSession) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-8">
          <div className="flex items-center space-x-3">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
            <span className="text-gray-700">Initializing chat session...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white w-full max-w-7xl h-[90vh] rounded-lg shadow-xl flex flex-col overflow-hidden">
        {/* Close Button */}
        <div className="absolute top-4 right-4 z-10">
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors bg-white rounded-full p-2 shadow-lg"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        {chatSession.currentScreen === 'conversation' ? (
          <ConversationScreen
            sessionId={sessionId}
            projectData={projectData}
            conversationHistory={chatSession.conversationHistory}
            uploadedFiles={chatSession.uploadedFiles}
            extractedTemplates={chatSession.extractedTemplates}
            onMessageSent={handleMessageSent}
            onFileUploaded={handleFileUploaded}
            onProceedToRefinement={handleProceedToRefinement}
          />
        ) : (
          <ContentRefinementScreen
            sessionId={sessionId}
            projectData={projectData}
            templates={chatSession.extractedTemplates}
            uploadedFiles={chatSession.uploadedFiles}
            currentIndex={chatSession.currentRefinementIndex}
            onBack={handleBackToConversation}
            onTemplateComplete={handleTemplateComplete}
            onAllComplete={handleAllComplete}
          />
        )}
      </div>
    </div>
  );
};

