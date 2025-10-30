export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  quickReplies?: string[];
  options?: string[];
  inputType?: 'text' | 'multiselect' | 'singleselect';
}

export interface CapturedData {
  projectName: string;
  projectDescription: string;
  coreFeatures: string[];
  targetAudience: string;
  technicalRequirements: string[];
  timeline: string;
  budget: string;
  successMetrics: string[];
}

export interface KnowledgeFileTemplate {
  id: string;
  title: string;
  description: string;
  category: string;
  content: string;
  frontmatter: Record<string, any>;
  status: 'pending_generation' | 'generated' | 'skipped';
}

export interface AIAgentConfig {
  role: string;
  name: string;
  description: string;
  provider: string;
  model: string;
  capabilities?: string[]; // Add this field
}

export interface ProjectBlueprint {
  projectName: string;
  projectMission: string;
  knowledgeFiles: KnowledgeFileTemplate[];
  aiSpecialists: AIAgentConfig[];
  usageGuidelines?: string;
}

export type ConversationState =
  | 'greeting'                    // Initial greeting
  | 'exploring_idea'              // Understanding the project idea
  | 'gathering_basics'            // Getting name, mission, description
  | 'defining_features'           // Collecting core features
  | 'identifying_audience'        // Understanding target users
  | 'technical_discussion'        // Optional technical requirements
  | 'suggesting_structure'        // AI suggests knowledge files & specialists
  | 'confirming_completeness'     // Final check before blueprint
  | 'ready_for_blueprint';        // All data collected, ready to generate

export interface FunctionCallResult {
  name: string;
  args: any;
  confidence: number;
  field?: keyof CapturedData;
  value?: any;
}

export interface ConfirmationState {
  id: string;
  field: keyof CapturedData;
  value: any;
  confidence: number;
  message: string;
  timestamp: Date;
  status: 'pending' | 'confirmed' | 'rejected' | 'edited';
}

export interface ConversationStrategy {
  approach: 'conversational' | 'guided' | 'proactive';
  shouldAskDirectQuestion: boolean;
  suggestedQuestion?: string;
  contextualHints: string[];
}

export interface QnASession {
  id: string;
  user_id: string;
  status: 'qna' | 'generating_files' | 'reviewing_chunks' | 'completed' | 'abandoned';
  current_phase: 'qna' | 'file_generation' | 'chunk_review';
  conversation_state: ConversationState;
  conversation_history: Message[];
  captured_data: CapturedData;
  project_blueprint: ProjectBlueprint | null;
  current_file_index: number;
  files_generated: number;
  total_files: number;
  project_id: string | null;
  session_timeout_at: Date;
  created_at: Date;
  updated_at: Date;
  last_activity_at: Date;
}

export interface SessionUpdate {
  status?: QnASession['status'];
  current_phase?: QnASession['current_phase'];
  conversation_state?: QnASession['conversation_state'];
  conversation_history?: Message[];
  captured_data?: CapturedData;
  project_blueprint?: ProjectBlueprint;
  current_file_index?: number;
  files_generated?: number;
  total_files?: number;
  project_id?: string;
  session_timeout_at?: Date;
  last_activity_at?: Date;
}

export interface ChunkData {
  index: number;
  content: string;
  metadata: {
    title?: string;
    category?: string;
    keywords?: string[];
    edited?: boolean;
    editedAt?: string;
    [key: string]: any;
  };
}
