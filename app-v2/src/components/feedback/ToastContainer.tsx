import { AlertCircle, CheckCircle, Info, X, XCircle } from 'lucide-react';
import React from 'react';
import { useToastStore } from '../../stores/useToastStore';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useToastStore();

  const getIcon = (type: 'info' | 'success' | 'warning' | 'error') => {
    switch (type) {
      case 'success':
        return <CheckCircle className="w-5 h-5" />;
      case 'warning':
        return <AlertCircle className="w-5 h-5" />;
      case 'error':
        return <XCircle className="w-5 h-5" />;
      default:
        return <Info className="w-5 h-5" />;
    }
  };

  const getStyles = (type: 'info' | 'success' | 'warning' | 'error') => {
    switch (type) {
      case 'success':
        return 'bg-success/10 border-success/30 text-success';
      case 'warning':
        return 'bg-warning/10 border-warning/30 text-warning';
      case 'error':
        return 'bg-danger/10 border-danger/30 text-danger';
      default:
        return 'bg-brand-500/10 border-brand-500/30 text-brand-500';
    }
  };

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 space-y-3 max-w-md pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`
            pointer-events-auto
            flex items-start space-x-3 p-4
            bg-surface border rounded-lg shadow-lg
            backdrop-blur-xl
            animate-in fade-in slide-in-from-right-5 duration-300
            ${getStyles(toast.type)}
          `}
        >
          <div className="flex-shrink-0 mt-0.5">
            {getIcon(toast.type)}
          </div>

          <p className="flex-1 text-sm text-text font-medium pr-2">
            {toast.message}
          </p>

          <button
            onClick={() => removeToast(toast.id)}
            className="flex-shrink-0 text-textMuted hover:text-text transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};

