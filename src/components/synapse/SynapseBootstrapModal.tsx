import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { BootstrapSessionService } from '../../services/BootstrapSessionService';
import { SynapseBootstrapService } from '../../services/SynapseBootstrapService';
import type {
  BootstrapSession,
  InitialAnalysis
} from '../../types/bootstrap';
import { AIAgentRosterForm } from './bootstrap-steps/AIAgentRosterForm';
import { AIAgentSystemPromptForm } from './bootstrap-steps/AIAgentSystemPromptForm';
import { AIAgentUsageGuidelinesForm } from './bootstrap-steps/AIAgentUsageGuidelinesForm';
import { FinalReviewForm } from './bootstrap-steps/FinalReviewForm';
import { InitialPromptForm } from './bootstrap-steps/InitialPromptForm';
import { KnowledgeFileContentForm } from './bootstrap-steps/KnowledgeFileContentForm';
import { KnowledgeFileTemplatesChoiceScreen } from './bootstrap-steps/KnowledgeFileTemplatesChoiceScreen';
import { KnowledgeFileTemplatesForm } from './bootstrap-steps/KnowledgeFileTemplatesForm';
import { ProjectSettingsForm } from './bootstrap-steps/ProjectSettingsForm';
import { BootstrapNavigation } from './BootstrapNavigation';
import { BootstrapProgressBar } from './BootstrapProgressBar';
import { BootstrapSidebar } from './BootstrapSidebar';
import { SynapseKnowledgeChatModal } from './SynapseKnowledgeChatModal';

interface Props {
  open: boolean;
  initialPrompt?: string;
  resumeSessionId?: string | null;
  onClose: () => void;
  onCreated?: (projectId: string) => void;
}

const STEP_TITLES = [
  'Project Description',
  'Project Settings',
  'Knowledge File Templates',
  'Knowledge File Content',
  'AI Agent Roster',
  'System Prompts',
  'Usage Guidelines',
  'Final Review'
];

export const SynapseBootstrapModal: React.FC<Props> = ({
  open,
  initialPrompt = '',
  resumeSessionId,
  onClose,
  onCreated
}) => {
  const { user } = useAuth();
  const [sessionId, setSessionId] = useState<string | null>(resumeSessionId || null);
  const [currentStep, setCurrentStep] = useState(1);
  const [sessionData, setSessionData] = useState<Partial<BootstrapSession>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());
  const [showAbandonConfirm, setShowAbandonConfirm] = useState(false);
  const [step3Choice, setStep3Choice] = useState<'none' | 'quick-setup' | 'synapse-chat'>('none');
  const [showSynapseChatModal, setShowSynapseChatModal] = useState(false);

  // Load existing session or create new one
  useEffect(() => {
    const initializeSession = async () => {
      if (!open || !user || isInitialized) return;

      setIsLoading(true);
      setError(null);

      try {
        if (resumeSessionId) {
          // Load existing session
          const session = await BootstrapSessionService.getSession(resumeSessionId);
          if (session) {
            setSessionId(session.id);
            setCurrentStep(session.current_step);
            setSessionData(session);

            // Calculate completed steps based on session data
            const completed = new Set<number>();
            if (session.gemini_initial_analysis) completed.add(1);
            if (session.project_name) completed.add(2);
            if (session.knowledge_files_data && session.knowledge_files_data.length > 0) completed.add(3);
            if (session.knowledge_files_data && session.knowledge_files_data.some(f => f.currentContent && f.currentContent.length > 200)) completed.add(4);
            if (session.ai_agents_data && session.ai_agents_data.length > 0) completed.add(5);
            if (session.ai_agents_data && session.ai_agents_data.some(a => a.system_prompt && a.system_prompt.length > 50)) completed.add(6);
            if (session.final_review_data) completed.add(7);
            setCompletedSteps(completed);
          } else {
            setError('Session not found');
          }
        } else {
          // Check if user already has an in-progress session
          const existingSessions = await BootstrapSessionService.getUserInProgressSessions(user.id);
          if (existingSessions.length > 0) {
            // Use the most recent session
            const session = existingSessions[0];
            setSessionId(session.id);
            setCurrentStep(session.current_step);
            setSessionData(session);

            // Calculate completed steps
            const completed = new Set<number>();
            if (session.gemini_initial_analysis) completed.add(1);
            if (session.project_name) completed.add(2);
            if (session.knowledge_files_data && session.knowledge_files_data.length > 0) completed.add(3);
            if (session.knowledge_files_data && session.knowledge_files_data.some(f => f.currentContent && f.currentContent.length > 200)) completed.add(4);
            if (session.ai_agents_data && session.ai_agents_data.length > 0) completed.add(5);
            if (session.ai_agents_data && session.ai_agents_data.some(a => a.system_prompt && a.system_prompt.length > 50)) completed.add(6);
            if (session.ai_agents_data && session.ai_agents_data.some(a => a.usage_guidelines && a.usage_guidelines.length > 100)) completed.add(7);
            if (session.final_review_data) completed.add(8);
            setCompletedSteps(completed);
          } else {
            // Create new session only if none exists
            const session = await BootstrapSessionService.createSession(user.id, initialPrompt);
            setSessionId(session.id);
            setCurrentStep(1);
            setSessionData(session);
            setCompletedSteps(new Set());
          }
        }
        setIsInitialized(true);
      } catch (err) {
        console.error('Error initializing session:', err);
        setError('Failed to initialize session. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };

    initializeSession();
  }, [open, user, resumeSessionId, isInitialized]);

  // Reset initialization when modal closes
  useEffect(() => {
    if (!open) {
      setIsInitialized(false);
      setStep3Choice('none');
    }
  }, [open]);

  // Initialize Step 3 choice based on existing files
  useEffect(() => {
    if (currentStep === 3 && sessionData.knowledge_files_data && sessionData.knowledge_files_data.length > 0) {
      // If files already exist, default to quick-setup so user can see/edit them
      if (step3Choice === 'none') {
        setStep3Choice('quick-setup');
      }
    }
  }, [currentStep, sessionData.knowledge_files_data]);

  const handleStepChange = async (newStep: number) => {
    if (!sessionId) return;

    setIsSaving(true);
    try {
      await BootstrapSessionService.setCurrentStep(sessionId, newStep);
      setCurrentStep(newStep);

      // Reset Step 3 choice when navigating away
      if (newStep !== 3) {
        setStep3Choice('none');
      }

      // Reload session data to get latest saved data
      const updatedSession = await BootstrapSessionService.getSession(sessionId);
      if (updatedSession) {
        setSessionData(updatedSession);

        // Update completed steps
        const completed = new Set<number>();
        if (updatedSession.gemini_initial_analysis) completed.add(1);
        if (updatedSession.project_name) completed.add(2);
        if (updatedSession.knowledge_files_data && updatedSession.knowledge_files_data.length > 0) completed.add(3);
        if (updatedSession.knowledge_files_data && updatedSession.knowledge_files_data.some(f => f.currentContent && f.currentContent.length > 200)) completed.add(4);
        if (updatedSession.ai_agents_data && updatedSession.ai_agents_data.length > 0) completed.add(5);
        if (updatedSession.ai_agents_data && updatedSession.ai_agents_data.some(a => a.system_prompt && a.system_prompt.length > 50)) completed.add(6);
        if (updatedSession.ai_agents_data && updatedSession.ai_agents_data.some(a => a.usage_guidelines && a.usage_guidelines.length > 100)) completed.add(7);
        if (updatedSession.final_review_data) completed.add(8);
        setCompletedSteps(completed);
      }
    } catch (err) {
      console.error('Error updating step:', err);
      setError('Failed to update step. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleNext = () => {
    if (currentStep < 8) {
      handleStepChange(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      handleStepChange(currentStep - 1);
    }
  };

  const handleEditStep = (step: number) => {
    handleStepChange(step);
  };

  const handleAnalysisComplete = (analysis: InitialAnalysis) => {
    setSessionData(prev => ({
      ...prev,
      gemini_initial_analysis: analysis
    }));
    setCompletedSteps(prev => new Set([...prev, 1]));
  };

  const handleProjectCreated = async () => {
    if (!sessionId || !user) return;

    try {
      // Create project from session data
      const result = await SynapseBootstrapService.bootstrapProjectFromSession(sessionId, user.id);

      // Mark session as completed
      await BootstrapSessionService.completeSession(sessionId, result.createdProjectId);

      onCreated?.(result.createdProjectId);
      onClose();
    } catch (err) {
      console.error('Error creating project:', err);
      setError('Failed to create project. Please try again.');
    }
  };

  const handleSaveAndExit = async () => {
    // Just close without abandoning the session - user can resume later
    setIsInitialized(false);
    // TODO: Add toast notification "Session saved. You can resume from the project selection screen."
    onClose();
  };

  const handleAbandonAndClose = async () => {
    if (currentStep < 7) {
      setShowAbandonConfirm(true);
    } else {
      await abandonSession();
    }
  };

  const abandonSession = async () => {
    if (sessionId && currentStep < 7) {
      // Mark session as abandoned if not completed
      try {
        await BootstrapSessionService.abandonSession(sessionId);
      } catch (err) {
        console.error('Error abandoning session:', err);
      }
    }
    setIsInitialized(false);
    setShowAbandonConfirm(false);
    onClose();
  };

  const handleClose = () => {
    // Default behavior - just close without abandoning
    handleSaveAndExit();
  };

  const handleSave = async () => {
    if (!sessionId) return;

    setIsSaving(true);
    try {
      // Save current step progress
      await BootstrapSessionService.setCurrentStep(sessionId, currentStep);

      // Reload session data
      const updatedSession = await BootstrapSessionService.getSession(sessionId);
      if (updatedSession) {
        setSessionData(updatedSession);
      }
    } catch (err) {
      console.error('Error saving progress:', err);
      setError('Failed to save progress. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return !!sessionData.gemini_initial_analysis;
      case 2:
        return !!sessionData.project_name && !!sessionData.mission_statement;
      case 3:
        return sessionData.knowledge_files_data && sessionData.knowledge_files_data.length > 0;
      case 4:
        // Check that all files have content
        return sessionData.knowledge_files_data &&
          sessionData.knowledge_files_data.every((f: any) =>
            f.currentContent &&
            f.currentContent.length > 200
          );
      case 5:
        return sessionData.ai_agents_data && sessionData.ai_agents_data.length > 0;
      case 6:
        return sessionData.ai_agents_data && sessionData.ai_agents_data.some(a => a.system_prompt && a.system_prompt.length > 50);
      case 7:
        return sessionData.ai_agents_data && sessionData.ai_agents_data.some(a => a.usage_guidelines && a.usage_guidelines.length > 100);
      case 8:
        return true; // Final review step - always allow proceeding
      default:
        return false;
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white w-full max-w-7xl h-[95vh] rounded-lg shadow-lg overflow-hidden flex">
        {/* Left Sidebar */}
        <BootstrapSidebar
          currentStep={currentStep}
          completedSteps={completedSteps}
          sessionData={sessionData as BootstrapSession}
          onStepClick={handleEditStep}
          onSaveAndExit={handleSaveAndExit}
        />

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col">
          {/* Header */}
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Synapse Project Bootstrapper</h2>
                <p className="text-gray-600 mt-1">
                  Step {currentStep} of 8: {STEP_TITLES[currentStep - 1]}
                </p>
              </div>
              <div className="flex items-center space-x-2">
                {currentStep < 8 && (
                  <button
                    onClick={handleSaveAndExit}
                    className="px-3 py-2 text-sm text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Save progress and exit (can resume later)"
                  >
                    Save & Exit
                  </button>
                )}
                <button
                  onClick={handleAbandonAndClose}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                  title="Close and abandon session"
                >
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-4">
              <BootstrapProgressBar current={currentStep} total={8} />
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-hidden">
            {isLoading ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                  <p className="mt-4 text-gray-600">
                    {resumeSessionId ? 'Loading session...' : 'Initializing...'}
                  </p>
                </div>
              </div>
            ) : error ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md">
                    <svg className="h-12 w-12 text-red-500 mx-auto mb-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    <h3 className="text-lg font-semibold text-red-800 mb-2">Error</h3>
                    <p className="text-red-700 mb-4">{error}</p>
                    <button
                      onClick={handleClose}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            ) : sessionId ? (
              <div className="h-full overflow-y-auto">
                {currentStep === 1 && (
                  <div className="p-6">
                    <InitialPromptForm
                      key={`step1-${sessionId}-${sessionData.initial_prompt_timestamp || 'new'}`}
                      sessionId={sessionId}
                      initialPrompt={sessionData.initial_prompt || initialPrompt}
                      isAnalysisComplete={!!sessionData.gemini_initial_analysis}
                      onAnalysisComplete={handleAnalysisComplete}
                      onNext={handleNext}
                      onBack={currentStep > 1 ? handleBack : undefined}
                    />
                  </div>
                )}

                {currentStep === 2 && sessionData.gemini_initial_analysis && (
                  <div className="p-6">
                    <ProjectSettingsForm
                      key={`step2-${sessionId}-${sessionData.project_settings_saved_at || 'new'}-${sessionData.project_name || ''}`}
                      sessionId={sessionId}
                      analysis={sessionData.gemini_initial_analysis}
                      initialData={{
                        projectName: sessionData.project_name,
                        projectDescription: sessionData.project_description,
                        missionStatement: sessionData.mission_statement,
                        highLevelGoals: sessionData.high_level_goals,
                        metadata: sessionData.project_metadata,
                        goalPriorities: sessionData.goal_priorities
                      }}
                      onNext={handleNext}
                      onBack={handleBack}
                    />
                  </div>
                )}

                {currentStep === 3 && sessionData.gemini_initial_analysis && (
                  <div className="p-6">
                    {step3Choice === 'none' ? (
                      <KnowledgeFileTemplatesChoiceScreen
                        projectData={{
                          name: sessionData.project_name || '',
                          missionStatement: sessionData.mission_statement || '',
                          goals: sessionData.high_level_goals || []
                        }}
                        existingFilesCount={(sessionData.knowledge_files_data || []).length}
                        onChooseQuickSetup={() => setStep3Choice('quick-setup')}
                        onChooseSynapseChat={() => {
                          setStep3Choice('synapse-chat');
                          setShowSynapseChatModal(true);
                        }}
                      />
                    ) : step3Choice === 'quick-setup' ? (
                      <KnowledgeFileTemplatesForm
                        key={`step3-${sessionId}-${sessionData.knowledge_files_saved_at || 'new'}-${JSON.stringify(sessionData.knowledge_files_data?.map(f => f.title) || [])}`}
                        sessionId={sessionId}
                        projectData={{
                          name: sessionData.project_name || '',
                          description: sessionData.project_description || '',
                          missionStatement: sessionData.mission_statement || '',
                          goals: sessionData.high_level_goals || [],
                          initialPrompt: sessionData.initial_prompt || '',
                          recommendedAreas: sessionData.gemini_initial_analysis?.recommendedKnowledgeAreas || []
                        }}
                        initialFiles={sessionData.knowledge_files_data}
                        onNext={handleNext}
                        onBack={() => setStep3Choice('none')}
                      />
                    ) : null}
                  </div>
                )}

                {currentStep === 4 && sessionData.gemini_initial_analysis && (
                  <div className="h-full">
                    <KnowledgeFileContentForm
                      key={`step4-${sessionId}-${sessionData.knowledge_files_saved_at || 'new'}-${JSON.stringify((sessionData.knowledge_files_data || []).map(f => ({ slug: f.slug, hasContent: !!(f.currentContent && f.currentContent.trim()) })))}`}
                      sessionId={sessionId}
                      projectData={{
                        name: sessionData.project_name || '',
                        description: sessionData.project_description || '',
                        missionStatement: sessionData.mission_statement || '',
                        goals: sessionData.high_level_goals || []
                      }}
                      initialFiles={sessionData.knowledge_files_data}
                      onNext={handleNext}
                      onBack={handleBack}
                    />
                  </div>
                )}

                {currentStep === 5 && sessionData.gemini_initial_analysis && (
                  <div className="p-6">
                    <AIAgentRosterForm
                      key={`step5-${sessionId}-${sessionData.ai_agents_saved_at || 'new'}-${JSON.stringify(sessionData.ai_agents_data?.map(a => a.name) || [])}`}
                      sessionId={sessionId}
                      projectData={{
                        name: sessionData.project_name || '',
                        description: sessionData.project_description || '',
                        missionStatement: sessionData.mission_statement || '',
                        goals: sessionData.goal_priorities?.map(g => g.goal) || [],
                        domain: sessionData.gemini_initial_analysis?.domain || '',
                        complexity: sessionData.gemini_initial_analysis?.complexity || 'medium',
                        knowledgeFiles: (sessionData.knowledge_files_data || []).map(f => ({
                          title: f.title,
                          description: f.description
                        }))
                      }}
                      initialAgents={sessionData.ai_agents_data || []}
                      onNext={handleNext}
                      onBack={handleBack}
                    />
                  </div>
                )}

                {currentStep === 6 && sessionData.gemini_initial_analysis && (
                  <div className="p-6">
                    <AIAgentSystemPromptForm
                      key={`step6-${sessionId}-${sessionData.ai_agents_saved_at || 'new'}-${JSON.stringify(sessionData.ai_agents_data?.map(a => a.name) || [])}`}
                      sessionId={sessionId}
                      projectData={{
                        name: sessionData.project_name || '',
                        description: sessionData.project_description || '',
                        missionStatement: sessionData.mission_statement || '',
                        goals: sessionData.goal_priorities?.map(g => g.goal) || [],
                        domain: sessionData.gemini_initial_analysis?.domain || '',
                        complexity: sessionData.gemini_initial_analysis?.complexity || 'medium',
                        knowledgeFiles: (sessionData.knowledge_files_data || []).map(f => ({
                          title: f.title,
                          description: f.description
                        }))
                      }}
                      initialAgents={sessionData.ai_agents_data || []}
                      onNext={handleNext}
                      onBack={handleBack}
                    />
                  </div>
                )}

                {currentStep === 7 && sessionData.gemini_initial_analysis && (
                  <div className="p-6">
                    <AIAgentUsageGuidelinesForm
                      key={`step7-${sessionId}-${sessionData.ai_agents_saved_at || 'new'}-${JSON.stringify(sessionData.ai_agents_data?.map(a => a.name) || [])}`}
                      sessionId={sessionId}
                      projectData={{
                        name: sessionData.project_name || '',
                        missionStatement: sessionData.mission_statement || '',
                        domain: sessionData.gemini_initial_analysis?.domain || '',
                        complexity: sessionData.gemini_initial_analysis?.complexity || 'medium',
                        knowledgeFiles: (sessionData.knowledge_files_data || []).map(f => ({
                          title: f.title,
                          description: f.description
                        }))
                      }}
                      initialAgents={sessionData.ai_agents_data || []}
                      onNext={handleNext}
                      onBack={handleBack}
                    />
                  </div>
                )}

                {currentStep === 8 && (
                  <div className="p-6">
                    <FinalReviewForm
                      sessionId={sessionId}
                      sessionData={sessionData}
                      onNext={handleProjectCreated}
                      onBack={handleBack}
                      onEditStep={handleEditStep}
                    />
                  </div>
                )}
              </div>
            ) : null}
          </div>

          {/* Navigation */}
          <BootstrapNavigation
            currentStep={currentStep}
            totalSteps={8}
            canProceed={canProceed()}
            onBack={handleBack}
            onNext={handleNext}
            onSave={handleSave}
            isSaving={isSaving}
          />
        </div>
      </div>

      {/* Synapse Knowledge Chat Modal */}
      {showSynapseChatModal && sessionId && (
        <SynapseKnowledgeChatModal
          open={showSynapseChatModal}
          sessionId={sessionId}
          projectData={{
            name: sessionData.project_name || '',
            missionStatement: sessionData.mission_statement || '',
            goals: sessionData.high_level_goals || []
          }}
          onComplete={async (templates) => {
            // Merge templates with existing files
            const existingFiles = (sessionData.knowledge_files_data || []) as any[];
            const mergedFiles = [...existingFiles, ...templates];

            // Save merged files to session
            await BootstrapSessionService.saveStep3Data(sessionId, mergedFiles);

            // Reload session data
            const updatedSession = await BootstrapSessionService.getSession(sessionId);
            if (updatedSession) {
              setSessionData(updatedSession);
              // Switch to Quick Setup to allow user to add more templates or proceed
              setStep3Choice('quick-setup');
            }

            setShowSynapseChatModal(false);
          }}
          onClose={() => {
            setShowSynapseChatModal(false);
            // If user closes without completing, allow them to choose again
            if ((sessionData.knowledge_files_data || []).length === 0) {
              setStep3Choice('none');
            }
          }}
        />
      )}

      {/* Abandon Confirmation Dialog */}
      {showAbandonConfirm && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-60">
          <div className="bg-white rounded-lg p-6 max-w-md mx-4 shadow-xl">
            <div className="flex items-center mb-4">
              <div className="flex-shrink-0">
                <svg className="h-8 w-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-lg font-medium text-gray-900">Abandon Session?</h3>
              </div>
            </div>
            <div className="mb-6">
              <p className="text-sm text-gray-600">
                This will permanently delete your bootstrap session and all progress. You won't be able to resume this session later.
              </p>
            </div>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowAbandonConfirm(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={abandonSession}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
              >
                Abandon Session
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};


