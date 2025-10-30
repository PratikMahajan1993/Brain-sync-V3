import { useCallback, useEffect, useState } from 'react';

interface NetworkState {
  online: boolean;
  pendingWrites: number;
}

export function useNetworkV2() {
  const [state, setState] = useState<NetworkState>({
    online: typeof navigator !== 'undefined' ? navigator.onLine : true,
    pendingWrites: 0,
  });

  useEffect(() => {
    const handleOnline = () => setState(prev => ({ ...prev, online: true }));
    const handleOffline = () => setState(prev => ({ ...prev, online: false }));

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const incrementPending = useCallback(() => {
    setState(prev => ({ ...prev, pendingWrites: prev.pendingWrites + 1 }));
  }, []);

  const decrementPending = useCallback(() => {
    setState(prev => ({ ...prev, pendingWrites: Math.max(0, prev.pendingWrites - 1) }));
  }, []);

  return {
    ...state,
    incrementPending,
    decrementPending,
  };
}

