import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

interface NetworkState {
  online: boolean;
  pendingWrites: number;

  // Actions
  setOnline: (online: boolean) => void;
  incrementPending: () => void;
  decrementPending: () => void;
  resetPending: () => void;
}

export const useNetworkStore = create<NetworkState>()(
  devtools(
    (set) => ({
      online: typeof navigator !== 'undefined' ? navigator.onLine : true,
      pendingWrites: 0,

      setOnline: (online) =>
        set({ online }, false, 'network/setOnline'),

      incrementPending: () =>
        set((state) => ({ pendingWrites: state.pendingWrites + 1 }), false, 'network/incrementPending'),

      decrementPending: () =>
        set((state) => ({ pendingWrites: Math.max(0, state.pendingWrites - 1) }), false, 'network/decrementPending'),

      resetPending: () =>
        set({ pendingWrites: 0 }, false, 'network/resetPending'),
    }),
    { name: 'NetworkStore' }
  )
);

// Set up online/offline listeners
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    useNetworkStore.getState().setOnline(true);
  });

  window.addEventListener('offline', () => {
    useNetworkStore.getState().setOnline(false);
  });
}

