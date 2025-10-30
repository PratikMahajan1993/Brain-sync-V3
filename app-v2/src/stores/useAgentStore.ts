import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

interface Agent {
  id: string;
  name: string;
  role: string;
  enabled: boolean;
  has_api_key: boolean;
}

interface AgentState {
  agents: Agent[];
  loading: boolean;
  error: string | null;

  // Actions
  loadAgents: (projectId: string) => Promise<void>;
  refreshAgents: (projectId: string) => Promise<void>;
  setAgents: (agents: Agent[]) => void;
  createAgent: (projectId: string, userId: string, data: any) => Promise<void>;
  updateAgent: (agentId: string, data: Partial<Agent>) => Promise<void>;
  deleteAgent: (agentId: string) => Promise<void>;
  toggleAgent: (agentId: string) => Promise<void>;
  clearError: () => void;
}

export const useAgentStore = create<AgentState>()(
  devtools(
    (set, get) => ({
      agents: [],
      loading: false,
      error: null,

      loadAgents: async (projectId) => {
        set({ loading: true, error: null }, false, 'agents/load/start');

        try {
          const { AgentService } = await import('@shared/services/AgentService');
          const agents = await AgentService.getAgents(projectId);
          set({ agents, loading: false }, false, 'agents/load/success');
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to load agents';
          set({ error: message, loading: false }, false, 'agents/load/error');
        }
      },

      refreshAgents: async (projectId) => {
        set({ loading: true, error: null }, false, 'agents/refresh/start');

        try {
          const { AgentService } = await import('@shared/services/AgentService');
          const agents = await AgentService.getAgents(projectId);
          set({ agents, loading: false }, false, 'agents/refresh/success');
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to refresh agents';
          set({ error: message, loading: false }, false, 'agents/refresh/error');
        }
      },

      setAgents: (agents) =>
        set({ agents }, false, 'agents/setAgents'),

      createAgent: async (projectId, userId, data) => {
        set({ loading: true, error: null }, false, 'agents/create/start');

        try {
          const { AgentService } = await import('@shared/services/AgentService');
          const newAgent = await AgentService.createAgent(projectId, {
            name: data.name,
            description: data.description,
            provider: data.provider || 'gemini',
            model: data.model || 'gemini-2.0-flash-exp',
            api_key: data.apiKey,
            system_prompt: data.systemPrompt,
          }, userId);

          // Add to local state
          set({
            agents: [...get().agents, newAgent],
            loading: false
          }, false, 'agents/create/success');
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to create agent';
          set({ error: message, loading: false }, false, 'agents/create/error');
          throw err;
        }
      },

      updateAgent: async (agentId, data) => {
        set({ loading: true, error: null }, false, 'agents/update/start');

        try {
          // TODO: Implement update logic
          // const { AgentService } = await import('@shared/services/AgentService');
          // await AgentService.updateAgent(agentId, data);

          // Update local state
          const updatedAgents = get().agents.map(agent =>
            agent.id === agentId ? { ...agent, ...data } : agent
          );
          set({ agents: updatedAgents, loading: false }, false, 'agents/update/success');
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to update agent';
          set({ error: message, loading: false }, false, 'agents/update/error');
          throw err;
        }
      },

      deleteAgent: async (agentId) => {
        set({ loading: true, error: null }, false, 'agents/delete/start');

        try {
          // TODO: Implement delete logic
          // const { AgentService } = await import('@shared/services/AgentService');
          // await AgentService.deleteAgent(agentId);

          // Remove from local state
          const updatedAgents = get().agents.filter(agent => agent.id !== agentId);
          set({ agents: updatedAgents, loading: false }, false, 'agents/delete/success');
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to delete agent';
          set({ error: message, loading: false }, false, 'agents/delete/error');
          throw err;
        }
      },

      toggleAgent: async (agentId) => {
        set({ loading: true, error: null }, false, 'agents/toggle/start');

        try {
          // TODO: Implement toggle logic
          // const { AgentService } = await import('@shared/services/AgentService');
          // await AgentService.toggleAgent(agentId);

          // Update local state
          const updatedAgents = get().agents.map(agent =>
            agent.id === agentId ? { ...agent, enabled: !agent.enabled } : agent
          );
          set({ agents: updatedAgents, loading: false }, false, 'agents/toggle/success');
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to toggle agent';
          set({ error: message, loading: false }, false, 'agents/toggle/error');
          throw err;
        }
      },

      clearError: () => set({ error: null }, false, 'agents/clearError'),
    }),
    { name: 'AgentStore' }
  )
);

