import type { BootstrapKnowledgeFile } from './bootstrap';

export interface SynapseKnowledgeChatSession {
  sessionId: string;
  conversationHistory: SynapseChatMessage[];
  uploadedFiles: UploadedRawFile[];
  extractedTemplates: BootstrapKnowledgeFile[];
  currentScreen: 'conversation' | 'content-refinement';
  currentRefinementIndex: number;
}

export interface SynapseChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  functionCall?: GeminiFunctionCall;
  functionResponse?: any;
}

export interface UploadedRawFile {
  id: string;
  filename: string;
  rawContent: string;
  uploadedAt: string;
  extractedTemplate?: BootstrapKnowledgeFile;
  processingStatus: 'pending' | 'extracting' | 'completed' | 'failed';
}

export interface GeminiFunctionCall {
  name: string;
  args: any;
}

// Function calling schemas (TypeScript only, used for client-side validation)
export interface ConfirmNewProjectFunction {
  isNewProject: boolean;
  hasExistingKnowledge: boolean;
  knowledgeDescription?: string;
}

export interface ProcessUploadedFileFunction {
  filename: string;
  suggestedTitle: string;
  suggestedCategory: string;
  suggestedDescription: string;
  keyTopics: string[];
}

export interface FinalizeTemplateListFunction {
  confirmedTemplates: string[];
  readyToProceed: boolean;
}



