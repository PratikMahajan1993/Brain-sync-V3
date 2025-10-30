export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface RAGWindowState {
  id: string;
  name: string;
  description: string;
  messages: ChatMessage[];
  isLoading: boolean;
  hasResponse: boolean;
}

export const RAG_STRATEGIES = {
  'simple-file': {
    id: 'simple-file',
    name: 'Simple File Search',
    description: 'Basic text search on file titles and summaries'
  },
  'file-hybrid': {
    id: 'file-hybrid',
    name: 'File-Level Hybrid',
    description: 'Hybrid search at file level using embeddings'
  },
  'chunk-optimized': {
    id: 'chunk-optimized',
    name: 'Chunk-Level Optimized',
    description: 'Optimized chunk search with small embeddings'
  },
  'chunk-advanced': {
    id: 'chunk-advanced',
    name: 'Chunk-Level Advanced',
    description: 'Advanced hybrid search with full embeddings and reranking'
  }
} as const;

