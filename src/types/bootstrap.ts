// Legacy interfaces (keeping for backward compatibility)
export interface ProjectBlueprint {
  project: {
    name: string;
    missionStatement: string;
    goals: string[];
    stakeholders?: string[];
    constraints?: string[];
    domains?: string[];
  };
  knowledgeTemplates: KnowledgeTemplate[];
}

export interface KnowledgeTemplate {
  slug: string;
  title: string;
  category: 'charter' | 'architecture' | 'research' | 'decision' | 'spec' | 'process' | 'other';
  description: string;
  frontmatter: Record<string, string | number | boolean | string[]>;
  sections: Array<{ heading: string; guidance: string }>;
}

export interface BootstrapResult {
  createdProjectId: string;
  createdFileIds: string[];
}

export interface FollowUpQuestion {
  id: string;
  question: string;
  hint?: string;
  field: string; // path to mutate in blueprint, e.g., project.goals
  type: 'text' | 'multi' | 'bool';
  options?: string[];
}

export interface BlueprintRefinement {
  questions: FollowUpQuestion[];
}

// New comprehensive bootstrap types
export interface BootstrapSession {
  id: string;
  user_id: string;
  session_status: 'in_progress' | 'completed' | 'abandoned';
  current_step: number;

  // Step 1: Initial prompt
  initial_prompt?: string;
  initial_prompt_timestamp?: string;
  gemini_initial_analysis?: InitialAnalysis;
  gemini_initial_response?: string;

  // Step 2: Project settings
  project_name?: string;
  project_description?: string;
  mission_statement?: string;
  high_level_goals?: string[];
  project_settings_gemini_suggestions?: ProjectSettingsSuggestions;
  project_settings_saved_at?: string;

  // Step 3: Knowledge files
  knowledge_files_data?: BootstrapKnowledgeFile[];
  knowledge_files_saved_at?: string;

  // Step 4: AI agents
  ai_agents_data?: BootstrapAIAgent[];
  ai_agents_gemini_suggestions?: AIAgentSuggestions;
  ai_agents_saved_at?: string;

  // Step 5: Final review
  final_review_data?: FinalReviewData;
  confirmed_at?: string;

  // Gemini interaction log
  gemini_interaction_log: GeminiInteraction[];

  // Final project creation
  created_project_id?: string;

  // Project metadata (for temporary project during Step 4)
  project_metadata?: {
    tempProjectId?: string;
  };

  // Timestamps
  created_at: string;
  updated_at: string;
  last_activity_at: string;
}

export interface InitialAnalysis {
  projectType: string;
  domain: string;
  complexity: 'low' | 'medium' | 'high';
  suggestedProjectName: string;
  keyObjectives: string[];
  identifiedConstraints: string[];
  recommendedKnowledgeAreas: string[];
  summary: string;
}

export interface ProjectSettingsSuggestions {
  suggestedName: string;
  suggestedDescription: string;
  missionStatement: string;
  highLevelGoals: string[];
}

export interface BootstrapKnowledgeFile {
  slug: string;
  title: string;
  category: string;
  description: string;
  frontmatter: Record<string, any>;
  sections: Array<{
    heading: string;
    content: string;
  }>;
  chatHistory: ChatMessage[];
  currentContent: string; // Full markdown content
  // New fields for Step 4 chunk workflow
  hasChunks?: boolean;
  chunkCount?: number;
  chunkStatus?: 'pending' | 'generating' | 'completed' | 'failed';
  savedFileId?: string; // Database ID after saving
}

export interface ChatMessage {
  role: 'user' | 'ai';
  message: string;
  timestamp: string;
  section?: string; // Which section this message targeted
}

export interface BootstrapAIAgent {
  name: string;
  description: string;
  provider: 'gemini' | 'openai' | 'anthropic' | 'custom';
  model: string;
  system_prompt: string;
  capabilities: string[];
  avatar_url?: string;
}

export interface AIAgentSuggestions {
  agents: BootstrapAIAgent[];
}

export interface FinalReviewData {
  projectSettings: {
    name: string;
    description: string;
    missionStatement: string;
    goals: string[];
  };
  knowledgeFiles: Array<{
    title: string;
    category: string;
    description: string;
  }>;
  aiAgents: Array<{
    name: string;
    description: string;
    capabilities: string[];
  }>;
}

export interface GeminiInteraction {
  step: number;
  timestamp: string;
  prompt: string;
  response: string;
  model: string;
  tokens?: number;
}

export interface BootstrapSessionData {
  sessionId: string | null;
  currentStep: number;
  sessionData: Partial<BootstrapSession>;
  isLoading: boolean;
  isSaving: boolean;
}

// Enhanced types for new bootstrap flow
export interface ProjectMetadata {
  timeline?: string;
  stakeholders?: string[];
  constraints?: string[];
  branding?: {
    primaryColor?: string;
    secondaryColor?: string;
    logo?: string;
  };
}

export interface GoalPriority {
  goal: string;
  priority: number; // 1-5 scale
  order: number;
}

export interface KnowledgeFileTemplate {
  id: string;
  template_name: string;
  industry: string;
  category: string;
  template_structure: {
    headings: string[];
    guidance: string;
  };
  is_default: boolean;
  use_count: number;
}

export interface FileRelationship {
  sourceFileId: string;
  targetFileId: string;
  relationshipType: 'depends_on' | 'references' | 'extends' | 'conflicts_with';
  description?: string;
}

export interface BootstrapError {
  id: string;
  session_id: string;
  step_number: number;
  error_type: string;
  error_message: string;
  error_details: any;
  retry_count: number;
  resolved: boolean;
  created_at: string;
}

// Enhanced AI Agent types for split generation
export interface BasicAgentInfo {
  id: string;
  name: string;
  description: string;
  capabilities: string[];
  priority: number; // 1-5 scale
}

export interface AgentWithPrompt extends BasicAgentInfo {
  system_prompt: string;
}

export interface AgentWithGuidelines extends AgentWithPrompt {
  usage_guidelines: string;
}

export interface ProjectBasicInfo {
  name: string;
  description: string;
  missionStatement: string;
  goals: string[];
  domain: string;
  complexity: string;
}

export interface ProjectContext {
  projectInfo: ProjectBasicInfo;
  knowledgeFiles: { title: string; description: string }[];
  existingAgents?: BasicAgentInfo[];
}

// Validation schemas
export interface ValidationStatus {
  settings: 'valid' | 'invalid' | 'warning';
  knowledge: 'valid' | 'invalid' | 'warning';
  agents: 'valid' | 'invalid' | 'warning';
}

export interface ValidationWarning {
  id: string;
  type: 'knowledge_file_too_short' | 'no_agents' | 'missing_metadata' | 'duplicate_names';
  message: string;
  severity: 'low' | 'medium' | 'high';
  fixable: boolean;
  step?: number;
}


