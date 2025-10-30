import { useCallback, useState } from 'react';

interface SettingsState {
  theme: 'dark' | 'light';
  shortcuts: Record<string, string>;
}

const DEFAULT_SHORTCUTS = {
  'new-project': 'Ctrl+N',
  'open-search': 'Ctrl+K',
  'toggle-sidebar': 'Ctrl+B',
};

export function useSettingsV2() {
  const [state, setState] = useState<SettingsState>({
    theme: 'dark',
    shortcuts: DEFAULT_SHORTCUTS,
  });

  const setTheme = useCallback((theme: 'dark' | 'light') => {
    setState(prev => ({ ...prev, theme }));
    // TODO: persist to localStorage or settings service
  }, []);

  const updateShortcut = useCallback((action: string, shortcut: string) => {
    setState(prev => ({
      ...prev,
      shortcuts: { ...prev.shortcuts, [action]: shortcut },
    }));
    // TODO: persist to localStorage
  }, []);

  return {
    ...state,
    setTheme,
    updateShortcut,
  };
}

