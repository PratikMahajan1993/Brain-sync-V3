import { clsx } from 'clsx';
import React from 'react';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Textarea: React.FC<TextareaProps> = ({
  label,
  error,
  helperText,
  className,
  id,
  ...props
}) => {
  const textareaId = id || `textarea-${Math.random().toString(36).substr(2, 9)}`;

  return (
    <div className="space-y-2">
      {label && (
        <label
          htmlFor={textareaId}
          className="block text-sm font-semibold text-text"
        >
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        className={clsx(
          'block w-full px-4 py-3 rounded-lg border transition-all duration-200 focus:outline-none text-sm resize-none',
          'bg-surface2 border-border text-text placeholder-textMuted',
          'focus:border-cyan-500/50 focus:ring-2 focus:ring-cyan-500/20',
          error && 'border-red-500/50 focus:border-red-500/60 focus:ring-red-500/20',
          className
        )}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? `${textareaId}-error` : helperText ? `${textareaId}-helper` : undefined}
        {...props}
      />
      {error && (
        <div id={`${textareaId}-error`} className="flex items-center space-x-1" role="alert">
          <svg className="h-4 w-4 text-danger" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <p className="text-sm text-danger">{error}</p>
        </div>
      )}
      {helperText && !error && (
        <p id={`${textareaId}-helper`} className="text-sm text-textMuted">{helperText}</p>
      )}
    </div>
  );
};

