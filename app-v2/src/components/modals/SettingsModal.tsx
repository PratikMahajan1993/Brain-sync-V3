import { Keyboard, Moon, Sun, X } from 'lucide-react';
import React, { useState } from 'react';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { useToastStore } from '../../stores/useToastStore';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';
import { Tabs } from '../ui/Tabs';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const { theme, shortcuts, setTheme, updateShortcut, resetShortcuts } = useSettingsStore();
  const { addToast } = useToastStore();
  const [activeTab, setActiveTab] = useState('general');

  const handleThemeToggle = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    addToast(`Theme changed to ${newTheme}`, 'success');
  };

  const handleShortcutChange = (action: string, shortcut: string) => {
    updateShortcut(action, shortcut);
    addToast('Shortcut updated', 'success');
  };

  const handleResetShortcuts = () => {
    resetShortcuts();
    addToast('Shortcuts reset to defaults', 'success');
  };

  const tabs = [
    { value: 'general', label: 'General' },
    { value: 'shortcuts', label: 'Shortcuts' },
    { value: 'about', label: 'About' },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-text">Settings</h2>
        <button
          onClick={onClose}
          className="text-textMuted hover:text-text transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <Tabs value={activeTab} onChange={setActiveTab} tabs={tabs}>
        {/* General Tab */}
        {activeTab === 'general' && (
          <div className="space-y-6 py-4">
            <div>
              <h3 className="text-lg font-medium text-text mb-4">Appearance</h3>
              <div className="flex items-center justify-between p-4 bg-surface-2 rounded-lg">
                <div className="flex items-center space-x-3">
                  {theme === 'dark' ? (
                    <Moon className="w-5 h-5 text-brand-500" />
                  ) : (
                    <Sun className="w-5 h-5 text-brand-500" />
                  )}
                  <div>
                    <p className="text-text font-medium">Theme</p>
                    <p className="text-sm text-textMuted">
                      Currently using {theme === 'dark' ? 'dark' : 'light'} mode
                    </p>
                  </div>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleThemeToggle}
                >
                  Toggle Theme
                </Button>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-medium text-text mb-4">AI Settings</h3>
              <p className="text-textMuted">
                AI model configuration will be available soon.
              </p>
            </div>
          </div>
        )}

        {/* Shortcuts Tab */}
        {activeTab === 'shortcuts' && (
          <div className="space-y-6 py-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <Keyboard className="w-5 h-5 text-brand-500" />
                <h3 className="text-lg font-medium text-text">Keyboard Shortcuts</h3>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleResetShortcuts}
              >
                Reset to Defaults
              </Button>
            </div>

            <div className="space-y-3">
              {Object.entries(shortcuts).map(([action, shortcut]) => (
                <div key={action} className="flex items-center justify-between p-3 bg-surface-2 rounded-lg">
                  <div>
                    <p className="text-text font-medium capitalize">
                      {action.replace(/-/g, ' ')}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Input
                      value={shortcut}
                      onChange={(e) => handleShortcutChange(action, e.target.value)}
                      className="w-32 text-center font-mono text-sm"
                      placeholder="Ctrl+..."
                    />
                  </div>
                </div>
              ))}
            </div>

            <p className="text-sm text-textMuted">
              Note: Keyboard shortcuts will be fully functional in the next release.
            </p>
          </div>
        )}

        {/* About Tab */}
        {activeTab === 'about' && (
          <div className="space-y-6 py-4">
            <div className="text-center">
              <h3 className="text-2xl font-bold text-text mb-2">Brain Sync</h3>
              <p className="text-textMuted mb-6">AI Collaborative Brainstorming Platform</p>
              <div className="inline-block px-3 py-1 bg-brand-500/20 text-brand-500 rounded-full text-sm font-medium">
                Version 0.1.0 Beta
              </div>
            </div>

            <div className="space-y-4 pt-4">
              <div className="p-4 bg-surface-2 rounded-lg">
                <p className="text-sm font-medium text-text mb-2">Features</p>
                <ul className="text-sm text-textMuted space-y-1 list-disc list-inside">
                  <li>Real-time AI collaboration</li>
                  <li>Knowledge base management</li>
                  <li>Custom AI agents</li>
                  <li>Project bootstrapping</li>
                  <li>Offline support (coming soon)</li>
                </ul>
              </div>

              <div className="p-4 bg-surface-2 rounded-lg">
                <p className="text-sm font-medium text-text mb-2">Tech Stack</p>
                <ul className="text-sm text-textMuted space-y-1">
                  <li>React + TypeScript + Tailwind CSS</li>
                  <li>Tauri (Desktop)</li>
                  <li>Supabase (Backend)</li>
                  <li>Zustand (State Management)</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </Tabs>

      <div className="flex justify-end pt-6 border-t border-border">
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      </div>
    </Modal>
  );
};

