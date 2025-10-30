import { ChevronLeft, ChevronRight, Save } from 'lucide-react';
import { cn } from '../../utils/cn';

interface BootstrapNavigationProps {
  currentStep: number;
  totalSteps: number;
  canProceed: boolean;
  onBack: () => void;
  onNext: () => void;
  onSave: () => void;
  isSaving?: boolean;
  className?: string;
}

export function BootstrapNavigation({
  currentStep,
  totalSteps,
  canProceed,
  onBack,
  onNext,
  onSave,
  isSaving = false,
  className
}: BootstrapNavigationProps) {
  const isFirstStep = currentStep === 1;
  const isLastStep = currentStep === totalSteps;

  return (
    <div className={cn('flex items-center justify-between p-4 bg-white border-t', className)}>
      {/* Back button */}
      <button
        onClick={onBack}
        disabled={isFirstStep}
        className={cn(
          'flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors',
          {
            'text-gray-400 cursor-not-allowed': isFirstStep,
            'text-gray-700 hover:bg-gray-100': !isFirstStep
          }
        )}
      >
        <ChevronLeft className="w-4 h-4" />
        Back
      </button>

      {/* Center - Save button */}
      <button
        onClick={onSave}
        disabled={isSaving}
        className={cn(
          'flex items-center gap-2 px-4 py-2 rounded-lg font-medium border transition-colors',
          {
            'text-gray-500 border-gray-300 cursor-not-allowed': isSaving,
            'text-gray-700 border-gray-300 hover:bg-gray-50': !isSaving
          }
        )}
      >
        <Save className="w-4 h-4" />
        {isSaving ? 'Saving...' : 'Save Progress'}
      </button>

      {/* Next button */}
      <button
        onClick={onNext}
        disabled={!canProceed}
        className={cn(
          'flex items-center gap-2 px-6 py-2 rounded-lg font-medium transition-colors',
          {
            'bg-gray-300 text-gray-500 cursor-not-allowed': !canProceed,
            'bg-blue-600 text-white hover:bg-blue-700': canProceed
          }
        )}
      >
        {isLastStep ? 'Create Project' : 'Next'}
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}

