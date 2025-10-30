/**
 * AI Agent Types and Interfaces
 * Defines the structure for AI agents in the Brain Sync platform
 */

// AI Provider types
export type AIProvider = 'gemini' | 'openai' | 'anthropic' | 'custom';

// Agent status types
export type AgentStatus = 'active' | 'inactive' | 'error';

// Agent capability types (for future infinite canvas integration)
export type AgentCapability = string;

// Main AI Agent interface
export interface AIAgent {
  id: string;
  project_id: string;
  name: string;
  description: string | null;
  provider: AIProvider;
  model: string;
  api_key_encrypted?: string | null;
  system_prompt: string | null;
  is_active: boolean | null;
  is_default: boolean | null;
  avatar_url?: string | null;
  capabilities: AgentCapability[] | null;
  created_by: string;
  created_at: string | null;
  updated_at: string | null;
}

// Agent creation/update input
export interface CreateAgentInput {
  name: string;
  description: string;
  provider: AIProvider;
  model: string;
  api_key?: string; // Will be encrypted before storage
  system_prompt: string;
  avatar_url?: string;
  capabilities: AgentCapability[];
}

export interface UpdateAgentInput extends Partial<CreateAgentInput> {
  is_active?: boolean;
}

// Agent response from API
export interface AgentResponse {
  content: string;
  agent_id: string;
  agent_name: string;
  timestamp: string;
  metadata?: {
    tokens_used?: number;
    response_time?: number;
    model_used?: string;
  };
}

// Agent selection for chat
export interface SelectedAgent {
  id: string;
  name: string;
  description: string;
  avatar_url?: string;
  capabilities: AgentCapability[];
  system_prompt: string;
}

// Default agent templates
export interface DefaultAgentTemplate {
  name: string;
  description: string;
  provider: AIProvider;
  model: string;
  system_prompt: string;
  capabilities: AgentCapability[];
  avatar_url?: string;
}

// Agent management context
export interface AgentManagementContext {
  agents: AIAgent[];
  selectedAgent: SelectedAgent | null;
  isLoading: boolean;
  error: string | null;
  createAgent: (input: CreateAgentInput) => Promise<AIAgent>;
  updateAgent: (id: string, input: UpdateAgentInput) => Promise<AIAgent>;
  deleteAgent: (id: string) => Promise<void>;
  selectAgent: (agent: SelectedAgent) => void;
  refreshAgents: () => Promise<void>;
}

// Agent API call configuration
export interface AgentAPIConfig {
  provider: AIProvider;
  model: string;
  api_key: string;
  system_prompt: string;
  max_tokens?: number;
  temperature?: number;
  top_p?: number;
}

// Agent conversation context
export interface AgentConversationContext {
  project_id: string;
  agent_id: string;
  user_id: string;
  conversation_id?: string;
  conversation_history: Array<{
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: string;
  }>;
  project_context?: {
    mission_statement?: string;
    high_level_goals?: string[];
    recent_activities?: string[];
  };
}

// Agent error types
export interface AgentError {
  code: 'API_KEY_INVALID' | 'API_QUOTA_EXCEEDED' | 'MODEL_UNAVAILABLE' | 'NETWORK_ERROR' | 'ENCRYPTION_ERROR' | 'UNKNOWN';
  message: string;
  agent_id?: string;
  timestamp: string;
}

// Agent usage statistics (for future implementation)
export interface AgentUsageStats {
  agent_id: string;
  total_calls: number;
  successful_calls: number;
  failed_calls: number;
  average_response_time: number;
  last_used: string;
  most_used_capabilities: AgentCapability[];
}

// Agent validation result
export interface AgentValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

// Agent search/filter options
export interface AgentFilterOptions {
  status?: AgentStatus;
  provider?: AIProvider;
  capabilities?: AgentCapability[];
  search_query?: string;
  is_default?: boolean;
}

// Agent list response
export interface AgentListResponse {
  agents: AIAgent[];
  total_count: number;
  has_more: boolean;
  next_cursor?: string;
}
