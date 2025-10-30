import { Check, Clock, Edit3, Save } from 'lucide-react';
import type { BootstrapSession } from '../../types/bootstrap';
import { cn } from '../../utils/cn';

interface BootstrapSidebarProps {
  currentStep: number;
  completedSteps: Set<number>;
  sessionData: BootstrapSession;
  onStepClick: (step: number) => void;
  onSaveAndExit: () => void;
  className?: string;
}

const STEP_LABELS = [
  'Project Description',
  'Project Settings',
  'Knowledge Templates',
  'Knowledge Content',
  'AI Agent Roster',
  'System Prompts',
  'Usage Guidelines',
  'Final Review'
];

const STEP_DESCRIPTIONS = [
  'Describe your project idea',
  'Define project goals and settings',
  'Select knowledge file templates',
  'Generate and edit content',
  'Choose AI agents for your project',
  'Generate system prompts for agents',
  'Create usage guidelines',
  'Review and create your project'
];

export function BootstrapSidebar({
  currentStep,
  completedSteps,
  sessionData,
  onStepClick,
  onSaveAndExit,
  className
}: BootstrapSidebarProps) {
  const getStepPreview = (step: number): string => {
    switch (step) {
      case 1:
        return sessionData.initial_prompt ? 'Analysis complete' : 'Not started';
      case 2:
        return sessionData.project_name ? `${sessionData.project_name}` : 'Not configured';
      case 3:
        const templatesCount = sessionData.knowledge_files_data?.length || 0;
        return templatesCount > 0 ? `${templatesCount} templates` : 'Not selected';
      case 4:
        const contentCount = sessionData.knowledge_files_data?.filter(f => f.currentContent && f.currentContent.length > 200).length || 0;
        return contentCount > 0 ? `${contentCount} files ready` : 'Not generated';
      case 5:
        const agentsCount = sessionData.ai_agents_data?.length || 0;
        return agentsCount > 0 ? `${agentsCount} agents` : 'Not configured';
      case 6:
        const systemPromptCount = sessionData.ai_agents_data?.filter(a => a.system_prompt && a.system_prompt.length > 50).length || 0;
        return systemPromptCount > 0 ? `${systemPromptCount} prompts` : 'Not generated';
      case 7:
        const guidelinesCount = sessionData.ai_agents_data?.filter(a => a.usage_guidelines && a.usage_guidelines.length > 100).length || 0;
        return guidelinesCount > 0 ? `${guidelinesCount} guidelines` : 'Not created';
      case 8:
        return sessionData.final_review_data ? 'Ready to create' : 'Not reviewed';
      default:
        return 'Not started';
    }
  };

  const getEstimatedTimeRemaining = (): string => {
    const completedCount = completedSteps.size;
    const totalSteps = 8;
    const remainingSteps = totalSteps - completedCount;

    if (remainingSteps <= 0) return 'Complete';
    if (remainingSteps <= 2) return '~5 minutes';
    if (remainingSteps <= 4) return '~10 minutes';
    return '~15 minutes';
  };

  return (
    <div className={cn('w-80 bg-gray-50 border-r border-gray-200 flex flex-col h-full', className)}>
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Project Setup</h2>
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Clock className="w-4 h-4" />
            {getEstimatedTimeRemaining()}
          </div>
        </div>

        {/* Session name */}
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={sessionData.session_name || 'Untitled Session'}
            className="text-sm font-medium text-gray-700 bg-transparent border-none outline-none flex-1"
            readOnly
          />
          <Edit3 className="w-4 h-4 text-gray-400" />
        </div>
      </div>

      {/* Steps */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {STEP_LABELS.map((label, index) => {
          const stepNumber = index + 1;
          const isCompleted = completedSteps.has(stepNumber);
          const isCurrent = stepNumber === currentStep;
          const isClickable = isCompleted || stepNumber === currentStep;

          return (
            <div
              key={stepNumber}
              onClick={() => isClickable && onStepClick(stepNumber)}
              className={cn(
                'p-4 rounded-lg cursor-pointer transition-all duration-200',
                {
                  'bg-blue-600 text-white shadow-lg': isCurrent,
                  'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200': isCompleted && !isCurrent,
                  'bg-gray-100 text-gray-400 cursor-not-allowed': !isCompleted && !isCurrent
                }
              )}
            >
              <div className="flex items-start gap-3">
                {/* Step indicator */}
                <div className={cn(
                  'flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium flex-shrink-0 mt-0.5',
                  {
                    'bg-blue-100 text-blue-600': isCurrent,
                    'bg-green-100 text-green-600': isCompleted && !isCurrent,
                    'bg-gray-200 text-gray-400': !isCompleted && !isCurrent
                  }
                )}>
                  {isCompleted ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    stepNumber
                  )}
                </div>

                {/* Step content */}
                <div className="flex-1 min-w-0">
                  <h3 className={cn(
                    'font-medium text-sm',
                    {
                      'text-white': isCurrent,
                      'text-gray-900': isCompleted && !isCurrent,
                      'text-gray-500': !isCompleted && !isCurrent
                    }
                  )}>
                    {label}
                  </h3>
                  <p className={cn(
                    'text-xs mt-1',
                    {
                      'text-blue-100': isCurrent,
                      'text-gray-600': isCompleted && !isCurrent,
                      'text-gray-400': !isCompleted && !isCurrent
                    }
                  )}>
                    {STEP_DESCRIPTIONS[index]}
                  </p>
                  <p className={cn(
                    'text-xs mt-1 font-medium',
                    {
                      'text-blue-200': isCurrent,
                      'text-gray-500': isCompleted && !isCurrent,
                      'text-gray-400': !isCompleted && !isCurrent
                    }
                  )}>
                    {getStepPreview(stepNumber)}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200">
        <button
          onClick={onSaveAndExit}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
        >
          <Save className="w-4 h-4" />
          Save & Exit
        </button>
      </div>
    </div>
  );
}

