import { ArrowLeft, ArrowRight, Check, Loader2, Sparkles, X } from 'lucide-react';
import React, { useState } from 'react';
import { useAuthStore } from '../../stores/useAuthStore';
import { useBootstrapStore } from '../../stores/useBootstrapStore';
import { useToastStore } from '../../stores/useToastStore';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Progress } from '../ui/Progress';
import { AgentRosterStep } from './AgentRosterStep';
import { ChunkReviewStep } from './ChunkReviewStep';
import { FinalReviewStep } from './FinalReviewStep';
import { InitialPromptStep } from './InitialPromptStep';
import { KnowledgeContentStep } from './KnowledgeContentStep';
import { KnowledgeTemplatesChoiceStep } from './KnowledgeTemplatesChoiceStep';
import { KnowledgeTemplatesQuickSetupStep } from './KnowledgeTemplatesQuickSetupStep';
import { ProjectSettingsStep } from './ProjectSettingsStep';
import { SaveFilesStep } from './SaveFilesStep';

interface BootstrapWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessionId?: string; // Optional: resume existing session
}

const STEPS = [
  { number: 1, title: 'Initial Prompt', description: 'Describe your project idea' },
  { number: 2, title: 'Project Settings', description: 'Define your project details' },
  { number: 3, title: 'Knowledge Templates', description: 'Choose template creation method' },
  { number: 4, title: 'Knowledge Content', description: 'Generate file content' },
  { number: 5, title: 'Save Files', description: 'Save and generate chunks' },
  { number: 6, title: 'Chunk Review', description: 'Review generated chunks' },
  { number: 7, title: 'AI Agents', description: 'Configure AI specialists' },
  { number: 8, title: 'Final Review', description: 'Review and confirm' },
];

export const BootstrapWizardModal: React.FC<BootstrapWizardModalProps> = ({
  isOpen,
  onClose,
  sessionId,
}) => {
  const { user } = useAuthStore();
  const {
    currentStep,
    setCurrentStep,
    currentSession,
    loading,
    error,
    resetWizard,
    loadSession,
  } = useBootstrapStore();
  const { addToast } = useToastStore();

  const [canProceed, setCanProceed] = useState(false);
  const [step3Choice, setStep3Choice] = useState<'none' | 'quick-setup' | 'synapse-chat'>('none');
  const [createdProjectId, setCreatedProjectId] = useState<string | null>(null);

  // Reset step3Choice when modal closes or step changes
  React.useEffect(() => {
    if (!isOpen || currentStep !== 3) {
      setStep3Choice('none');
    }
  }, [isOpen, currentStep]);

  const handleNext = () => {
    if (currentStep < STEPS.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleClose = () => {
    if (loading) return;

    if (currentSession && !currentSession.created_project_id) {
      // Warn about unsaved progress
      const confirm = window.confirm(
        'Your progress will be saved. You can resume this bootstrap session later. Close anyway?'
      );
      if (!confirm) return;
    }

    resetWizard();
    onClose();
  };

  const handleFinish = async () => {
    // TODO: Final project creation logic
    addToast('Bootstrap completed successfully!', 'success');
    resetWizard();
    onClose();
  };

  const progressPercentage = ((currentStep - 1) / (STEPS.length - 1)) * 100;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <Sparkles className="w-6 h-6 text-brand-500" />
          <div>
            <h2 className="text-xl font-semibold text-text">
              {sessionId ? 'Resume Bootstrap' : 'New Project Bootstrap'}
            </h2>
            <p className="text-sm text-textMuted">
              {STEPS[currentStep - 1]?.title} - {STEPS[currentStep - 1]?.description}
            </p>
          </div>
        </div>
        <button
          onClick={handleClose}
          disabled={loading}
          className="text-textMuted hover:text-text transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Progress Bar */}
      <div className="mb-6">
        <div className="flex justify-between mb-2">
          {STEPS.map((step, index) => (
            <div
              key={step.number}
              className={`flex items-center ${index < STEPS.length - 1 ? 'flex-1' : ''
                }`}
            >
              <div
                className={`
                  flex items-center justify-center w-8 h-8 rounded-full border-2 transition-colors
                  ${step.number < currentStep
                    ? 'bg-brand-500 border-brand-500'
                    : step.number === currentStep
                      ? 'border-brand-500 text-brand-500'
                      : 'border-border text-textMuted'
                  }
                `}
              >
                {step.number < currentStep ? (
                  <Check className="w-4 h-4 text-white" />
                ) : (
                  <span className="text-sm font-medium">{step.number}</span>
                )}
              </div>

              {index < STEPS.length - 1 && (
                <div
                  className={`
                    flex-1 h-0.5 mx-2 transition-colors
                    ${step.number < currentStep ? 'bg-brand-500' : 'bg-border'}
                  `}
                />
              )}
            </div>
          ))}
        </div>
        <Progress value={progressPercentage} className="mt-2" />
      </div>

      {/* Error Display */}
      {error && (
        <div className="mb-4 p-3 bg-danger/10 border border-danger/30 rounded-lg">
          <p className="text-sm text-danger">{error}</p>
        </div>
      )}

      {/* Step Content */}
      <div className="mb-6 min-h-[400px]">
        {currentStep === 1 && (
          <InitialPromptStep onValidityChange={setCanProceed} />
        )}
        {currentStep === 2 && (
          <ProjectSettingsStep onValidityChange={setCanProceed} />
        )}
        {currentStep === 3 && (
          step3Choice === 'none' ? (
            <KnowledgeTemplatesChoiceStep
              existingFilesCount={(currentSession?.knowledge_files_data || []).length}
              onChooseQuickSetup={() => {
                setStep3Choice('quick-setup');
                setCanProceed(false); // Will be set to true when templates are selected
              }}
              onChooseSynapseChat={() => {
                setStep3Choice('synapse-chat');
                // TODO: Open Synapse Chat modal
                addToast('Synapse Chat integration coming soon', 'info');
              }}
            />
          ) : step3Choice === 'quick-setup' ? (
            <KnowledgeTemplatesQuickSetupStep
              onValidityChange={setCanProceed}
            />
          ) : null
        )}
        {currentStep === 4 && (
          <KnowledgeContentStep onValidityChange={setCanProceed} />
        )}
        {currentStep === 5 && (
          <SaveFilesStep onValidityChange={setCanProceed} />
        )}
        {currentStep === 6 && (
          <ChunkReviewStep onValidityChange={setCanProceed} />
        )}
        {currentStep === 7 && (
          <AgentRosterStep onValidityChange={setCanProceed} />
        )}
        {currentStep === 8 && (
          <FinalReviewStep
            onValidityChange={setCanProceed}
            onComplete={(projectId) => {
              setCreatedProjectId(projectId);
              addToast('Project created successfully!', 'success');
              setTimeout(() => {
                resetWizard();
                onClose();
                // TODO: Navigate to project dashboard
              }, 1500);
            }}
          />
        )}
      </div>

      {/* Navigation Footer */}
      <div className="flex justify-between items-center pt-6 border-t border-border">
        <Button
          variant="secondary"
          onClick={handlePrevious}
          disabled={currentStep === 1 || loading}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Previous
        </Button>

        <div className="text-sm text-textMuted">
          Step {currentStep} of {STEPS.length}
        </div>

        {currentStep < STEPS.length ? (
          <Button
            variant="primary"
            onClick={handleNext}
            disabled={!canProceed || loading}
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                Next
                <ArrowRight className="w-4 h-4 ml-2" />
              </>
            )}
          </Button>
        ) : (
          <Button
            variant="primary"
            onClick={handleFinish}
            disabled={!canProceed || loading}
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Creating Project...
              </>
            ) : (
              <>
                <Check className="w-4 h-4 mr-2" />
                Finish & Create Project
              </>
            )}
          </Button>
        )}
      </div>
    </Modal>
  );
};

