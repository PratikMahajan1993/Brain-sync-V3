import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

interface SettingsState {
  theme: 'dark' | 'light';
  shortcuts: Record<string, string>;

  // Actions
  setTheme: (theme: 'dark' | 'light') => void;
  updateShortcut: (action: string, shortcut: string) => void;
  resetShortcuts: () => void;
}

const DEFAULT_SHORTCUTS = {
  'new-project': 'Ctrl+N',
  'open-search': 'Ctrl+K',
  'toggle-sidebar': 'Ctrl+B',
  'save': 'Ctrl+S',
  'close-tab': 'Ctrl+W',
};

export const useSettingsStore = create<SettingsState>()(
  devtools(
    persist(
      (set) => ({
        theme: 'dark',
        shortcuts: DEFAULT_SHORTCUTS,

        setTheme: (theme) =>
          set({ theme }, false, 'settings/setTheme'),

        updateShortcut: (action, shortcut) =>
          set((state) => ({
            shortcuts: { ...state.shortcuts, [action]: shortcut }
          }), false, 'settings/updateShortcut'),

        resetShortcuts: () =>
          set({ shortcuts: DEFAULT_SHORTCUTS }, false, 'settings/resetShortcuts'),
      }),
      {
        name: 'brain-sync-settings',
      }
    ),
    { name: 'SettingsStore' }
  )
);

