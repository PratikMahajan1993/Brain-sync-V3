import { AlertCircle, RefreshCw, WifiOff } from 'lucide-react';
import React from 'react';
import { useNetworkStore } from '../../stores/useNetworkStore';
import { Button } from '../ui/Button';

interface OfflineBannerProps {
  onRetry?: () => void;
}

export const OfflineBanner: React.FC<OfflineBannerProps> = ({ onRetry }) => {
  const { online, pendingWrites } = useNetworkStore();

  if (online) return null;

  return (
    <div className="bg-warning/20 border-b border-warning/30 px-4 py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <WifiOff className="w-5 h-5 text-warning flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-text">
              You are currently offline
            </p>
            <p className="text-xs text-textMuted">
              {pendingWrites > 0 ? (
                <>
                  {pendingWrites} {pendingWrites === 1 ? 'change' : 'changes'} waiting to sync
                </>
              ) : (
                'Changes will be saved when you reconnect'
              )}
            </p>
          </div>
        </div>

        {onRetry && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onRetry}
            className="flex items-center space-x-2"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Retry</span>
          </Button>
        )}
      </div>
    </div>
  );
};

// Standalone component for use in pages
export const OfflineIndicator: React.FC = () => {
  const { online } = useNetworkStore();

  if (online) return null;

  return (
    <div className="flex items-center space-x-2 px-3 py-1.5 bg-warning/20 border border-warning/30 rounded-full">
      <WifiOff className="w-4 h-4 text-warning" />
      <span className="text-xs font-medium text-warning">Offline</span>
    </div>
  );
};

// Pending writes indicator
export const PendingWritesIndicator: React.FC = () => {
  const { pendingWrites } = useNetworkStore();

  if (pendingWrites === 0) return null;

  return (
    <div className="flex items-center space-x-2 px-3 py-1.5 bg-brand-500/20 border border-brand-500/30 rounded-full">
      <AlertCircle className="w-4 h-4 text-brand-500 animate-pulse" />
      <span className="text-xs font-medium text-brand-500">
        {pendingWrites} pending
      </span>
    </div>
  );
};

