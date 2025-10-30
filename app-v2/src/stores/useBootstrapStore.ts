import type { BootstrapSession } from '@shared/types/bootstrap';
import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

interface BootstrapState {
  // Current session
  currentSession: BootstrapSession | null;
  sessions: BootstrapSession[];

  // UI state
  loading: boolean;
  error: string | null;
  currentStep: number;

  // Step-specific data
  initialPrompt: string;
  projectName: string;
  projectDescription: string;
  missionStatement: string;
  highLevelGoals: string[];

  // Actions
  loadSessions: (userId: string) => Promise<void>;
  loadSession: (sessionId: string) => Promise<void>;
  createSession: (userId: string, initialPrompt: string) => Promise<BootstrapSession>;
  updateSession: (sessionId: string, updates: Partial<BootstrapSession>) => Promise<void>;
  setCurrentStep: (step: number) => void;

  // Step data setters
  setInitialPrompt: (prompt: string) => void;
  setProjectSettings: (settings: {
    name: string;
    description: string;
    mission: string;
    goals: string[];
  }) => void;

  // Reset
  resetWizard: () => void;
  clearError: () => void;
}

export const useBootstrapStore = create<BootstrapState>()(
  devtools(
    (set, get) => ({
      currentSession: null,
      sessions: [],
      loading: false,
      error: null,
      currentStep: 1,

      initialPrompt: '',
      projectName: '',
      projectDescription: '',
      missionStatement: '',
      highLevelGoals: [],

      loadSessions: async (userId) => {
        set({ loading: true, error: null }, false, 'bootstrap/loadSessions/start');

        try {
          const { BootstrapSessionService } = await import('@shared/services/BootstrapSessionService');
          const sessions = await BootstrapSessionService.getUserInProgressSessions(userId);
          set({ sessions, loading: false }, false, 'bootstrap/loadSessions/success');
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to load sessions';
          set({ error: message, loading: false }, false, 'bootstrap/loadSessions/error');
        }
      },

      loadSession: async (sessionId) => {
        set({ loading: true, error: null }, false, 'bootstrap/loadSession/start');

        try {
          const { BootstrapSessionService } = await import('@shared/services/BootstrapSessionService');
          const session = await BootstrapSessionService.getSession(sessionId);

          if (!session) {
            throw new Error('Session not found');
          }

          // Populate local state from session
          set({
            currentSession: session,
            currentStep: session.current_step || 1,
            initialPrompt: session.initial_prompt || '',
            projectName: session.project_name || '',
            projectDescription: session.project_description || '',
            missionStatement: session.mission_statement || '',
            highLevelGoals: session.high_level_goals || [],
            loading: false
          }, false, 'bootstrap/loadSession/success');
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to load session';
          set({ error: message, loading: false }, false, 'bootstrap/loadSession/error');
        }
      },

      createSession: async (userId, initialPrompt) => {
        set({ loading: true, error: null }, false, 'bootstrap/createSession/start');

        try {
          const { BootstrapSessionService } = await import('@shared/services/BootstrapSessionService');
          const session = await BootstrapSessionService.createSession(userId, initialPrompt);

          set({
            currentSession: session,
            initialPrompt,
            currentStep: 1,
            loading: false
          }, false, 'bootstrap/createSession/success');

          return session;
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to create session';
          set({ error: message, loading: false }, false, 'bootstrap/createSession/error');
          throw err;
        }
      },

      updateSession: async (sessionId, updates) => {
        set({ loading: true, error: null }, false, 'bootstrap/updateSession/start');

        try {
          const { BootstrapSessionService } = await import('@shared/services/BootstrapSessionService');
          await BootstrapSessionService.updateSession(sessionId, updates);

          // Update local state
          const currentSession = get().currentSession;
          if (currentSession && currentSession.id === sessionId) {
            set({
              currentSession: { ...currentSession, ...updates },
              loading: false
            }, false, 'bootstrap/updateSession/success');
          } else {
            set({ loading: false }, false, 'bootstrap/updateSession/success');
          }
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to update session';
          set({ error: message, loading: false }, false, 'bootstrap/updateSession/error');
          throw err;
        }
      },

      setCurrentStep: (step) =>
        set({ currentStep: step }, false, 'bootstrap/setCurrentStep'),

      setInitialPrompt: (prompt) =>
        set({ initialPrompt: prompt }, false, 'bootstrap/setInitialPrompt'),

      setProjectSettings: (settings) =>
        set({
          projectName: settings.name,
          projectDescription: settings.description,
          missionStatement: settings.mission,
          highLevelGoals: settings.goals
        }, false, 'bootstrap/setProjectSettings'),

      resetWizard: () =>
        set({
          currentSession: null,
          currentStep: 1,
          initialPrompt: '',
          projectName: '',
          projectDescription: '',
          missionStatement: '',
          highLevelGoals: [],
          error: null
        }, false, 'bootstrap/resetWizard'),

      clearError: () => set({ error: null }, false, 'bootstrap/clearError'),
    }),
    { name: 'BootstrapStore' }
  )
);

