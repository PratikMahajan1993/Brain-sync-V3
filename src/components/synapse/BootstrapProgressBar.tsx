import { cn } from '../../utils/cn';

interface BootstrapProgressBarProps {
  current: number;
  total: number;
  className?: string;
}

export function BootstrapProgressBar({ current, total, className }: BootstrapProgressBarProps) {
  const progress = (current / total) * 100;

  return (
    <div className={cn('w-full', className)}>
      {/* Progress bar */}
      <div className="relative h-2 bg-gray-200 rounded-full overflow-hidden">
        <div
          className="h-full bg-blue-600 transition-all duration-500 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Step markers */}
      <div className="flex justify-between mt-2">
        {Array.from({ length: total }).map((_, i) => {
          const stepNumber = i + 1;
          const isCompleted = stepNumber < current;
          const isCurrent = stepNumber === current;
          const isPending = stepNumber > current;

          return (
            <div
              key={stepNumber}
              className={cn(
                'flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium transition-all duration-300',
                {
                  'bg-blue-600 text-white': isCompleted,
                  'bg-blue-100 text-blue-600 border-2 border-blue-600': isCurrent,
                  'bg-gray-200 text-gray-500': isPending
                }
              )}
            >
              {isCompleted ? (
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              ) : (
                stepNumber
              )}
            </div>
          );
        })}
      </div>

      {/* Progress text */}
      <div className="text-center mt-2 text-sm text-gray-600">
        Step {current} of {total} • {Math.round(progress)}% complete
      </div>
    </div>
  );
}
