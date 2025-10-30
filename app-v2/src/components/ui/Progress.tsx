import { clsx } from 'clsx';
import React from 'react';

export interface ProgressProps {
  value: number;
  max?: number;
  variant?: 'linear' | 'circular';
  size?: 'sm' | 'md' | 'lg';
  color?: 'primary' | 'success' | 'warning' | 'danger';
  showLabel?: boolean;
  label?: string;
  className?: string;
}

export const Progress: React.FC<ProgressProps> = ({
  value,
  max = 100,
  variant = 'linear',
  size = 'md',
  color = 'primary',
  showLabel = false,
  label,
  className,
}) => {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

  if (variant === 'circular') {
    return (
      <CircularProgress
        percentage={percentage}
        size={size}
        color={color}
        showLabel={showLabel}
        label={label}
        className={className}
      />
    );
  }

  return (
    <LinearProgress
      percentage={percentage}
      size={size}
      color={color}
      showLabel={showLabel}
      label={label}
      className={className}
    />
  );
};

// Linear Progress
const LinearProgress: React.FC<{
  percentage: number;
  size: 'sm' | 'md' | 'lg';
  color: string;
  showLabel: boolean;
  label?: string;
  className?: string;
}> = ({ percentage, size, color, showLabel, label, className }) => {
  const heightClasses = {
    sm: 'h-1',
    md: 'h-2',
    lg: 'h-3',
  };

  const colorClasses = {
    primary: 'bg-brand-500',
    success: 'bg-success',
    warning: 'bg-warning',
    danger: 'bg-danger',
  };

  return (
    <div className={clsx('w-full', className)}>
      {(showLabel || label) && (
        <div className="flex items-center justify-between mb-2">
          {label && <span className="text-sm font-medium text-text">{label}</span>}
          {showLabel && (
            <span className="text-sm font-medium text-textMuted">
              {Math.round(percentage)}%
            </span>
          )}
        </div>
      )}

      <div
        className={clsx(
          'w-full bg-surface-2 rounded-full overflow-hidden',
          heightClasses[size]
        )}
        role="progressbar"
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={clsx(
            'h-full rounded-full transition-all duration-300 ease-out',
            colorClasses[color as keyof typeof colorClasses]
          )}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};

// Circular Progress
const CircularProgress: React.FC<{
  percentage: number;
  size: 'sm' | 'md' | 'lg';
  color: string;
  showLabel: boolean;
  label?: string;
  className?: string;
}> = ({ percentage, size, color, showLabel, label, className }) => {
  const sizes = {
    sm: 40,
    md: 64,
    lg: 96,
  };

  const strokeWidths = {
    sm: 4,
    md: 6,
    lg: 8,
  };

  const colorClasses = {
    primary: 'text-brand-500',
    success: 'text-success',
    warning: 'text-warning',
    danger: 'text-danger',
  };

  const circleSize = sizes[size];
  const strokeWidth = strokeWidths[size];
  const radius = (circleSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;

  return (
    <div className={clsx('inline-flex flex-col items-center', className)}>
      <div className="relative" style={{ width: circleSize, height: circleSize }}>
        <svg
          className="transform -rotate-90"
          width={circleSize}
          height={circleSize}
          role="progressbar"
          aria-valuenow={percentage}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          {/* Background circle */}
          <circle
            cx={circleSize / 2}
            cy={circleSize / 2}
            r={radius}
            stroke="currentColor"
            strokeWidth={strokeWidth}
            fill="none"
            className="text-surface-2"
          />

          {/* Progress circle */}
          <circle
            cx={circleSize / 2}
            cy={circleSize / 2}
            r={radius}
            stroke="currentColor"
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className={clsx(
              'transition-all duration-300 ease-out',
              colorClasses[color as keyof typeof colorClasses]
            )}
          />
        </svg>

        {/* Center label */}
        {showLabel && (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-sm font-semibold text-text">
              {Math.round(percentage)}%
            </span>
          </div>
        )}
      </div>

      {label && (
        <span className="mt-2 text-sm font-medium text-text">{label}</span>
      )}
    </div>
  );
};

// Indeterminate Progress (for unknown duration tasks)
export const IndeterminateProgress: React.FC<{
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}> = ({ size = 'md', className }) => {
  const heightClasses = {
    sm: 'h-1',
    md: 'h-2',
    lg: 'h-3',
  };

  return (
    <div
      className={clsx(
        'w-full bg-surface-2 rounded-full overflow-hidden',
        heightClasses[size],
        className
      )}
      role="progressbar"
      aria-valuetext="Loading..."
    >
      <div
        className="h-full bg-brand-500 rounded-full animate-indeterminate"
        style={{
          width: '30%',
        }}
      />
    </div>
  );
};

