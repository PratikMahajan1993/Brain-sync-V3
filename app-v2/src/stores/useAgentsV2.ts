import { useCallback, useState } from 'react';

interface Agent {
  id: string;
  name: string;
  role: string;
  enabled: boolean;
  has_api_key: boolean;
}

interface AgentsState {
  agents: Agent[];
  loading: boolean;
  error: string | null;
}

export function useAgentsV2() {
  const [state, setState] = useState<AgentsState>({
    agents: [],
    loading: false,
    error: null,
  });

  const setAgents = useCallback((agents: Agent[]) => {
    setState(prev => ({ ...prev, agents }));
  }, []);

  const setLoading = useCallback((loading: boolean) => {
    setState(prev => ({ ...prev, loading }));
  }, []);

  const setError = useCallback((error: string | null) => {
    setState(prev => ({ ...prev, error }));
  }, []);

  // Load agents from shared service
  const loadAgents = useCallback(async (projectId: string) => {
    setLoading(true);
    setError(null);
    try {
      const { AgentService } = await import('@shared/services/AgentService');
      const agents = await AgentService.getAgents(projectId);
      setAgents(agents);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load agents');
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError, setAgents]);

  return {
    ...state,
    setAgents,
    loadAgents,
  };
}

