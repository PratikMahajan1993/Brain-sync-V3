/**
 * Type definitions for Query Bot feature
 */

export interface BotMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  isStreaming?: boolean;
}

export interface QueryGenerationOptions {
  goal: string;
  projectId: string;
  annK?: number;
  contextChunks?: number;
  temperature?: number;
}

export interface QueryGenerationResult {
  query: string;
  context: string;
  chunks: any[];
  metadata: {
    chunksUsed: number;
    generationTime: number;
    avgSemanticScore: number;
    avgKeywordScore: number;
  };
}

export interface QueryTemplate {
  id: string;
  name: string;
  description: string;
  goalTemplate: string;
  category: 'ann' | 'keyword' | 'semantic' | 'recency' | 'edge-case' | 'negative';
}

export interface RefinementOption {
  id: string;
  label: string;
  instruction: string;
}

export const QUERY_TEMPLATES: QueryTemplate[] = [
  {
    id: 'ann-test',
    name: 'ANN Search Test',
    description: 'Test Approximate Nearest Neighbor search with distinctive terms',
    goalTemplate: 'Create a query to test ANN search capabilities using distinctive terms from the knowledge base',
    category: 'ann'
  },
  {
    id: 'keyword-exact',
    name: 'Keyword Matching',
    description: 'Test BM25 keyword search with exact terms',
    goalTemplate: 'Generate a query with exact function names, table names, or technical terms to test keyword matching',
    category: 'keyword'
  },
  {
    id: 'semantic-synonyms',
    name: 'Semantic Understanding',
    description: 'Test semantic search with synonyms and paraphrasing',
    goalTemplate: 'Create a query using synonyms and paraphrased concepts to test semantic understanding',
    category: 'semantic'
  },
  {
    id: 'recency-test',
    name: 'Recency Scoring',
    description: 'Test retrieval of recent vs old content',
    goalTemplate: 'Generate a query that should favor recently updated content over older content',
    category: 'recency'
  },
  {
    id: 'ambiguous-query',
    name: 'Ambiguous Query',
    description: 'Test with multi-concept or vague queries',
    goalTemplate: 'Create an ambiguous query with multiple concepts to test retrieval quality and ranking',
    category: 'edge-case'
  },
  {
    id: 'negative-test',
    name: 'Negative Test',
    description: 'Query for information not in knowledge base',
    goalTemplate: 'Generate a query asking for information that likely does not exist in the knowledge base',
    category: 'negative'
  }
];

export const REFINEMENT_OPTIONS: RefinementOption[] = [
  {
    id: 'more-specific',
    label: 'Make More Specific',
    instruction: 'Make the query more specific and targeted, using exact terminology from the knowledge base.'
  },
  {
    id: 'more-challenging',
    label: 'Make More Challenging',
    instruction: 'Make the query more challenging by adding complexity, multiple concepts, or edge cases.'
  },
  {
    id: 'focus-keyword',
    label: 'Focus on Keywords',
    instruction: 'Revise the query to emphasize exact keyword matching with technical terms, function names, or identifiers.'
  },
  {
    id: 'focus-semantic',
    label: 'Focus on Semantics',
    instruction: 'Revise the query to use more paraphrasing, synonyms, and conceptual understanding rather than exact terms.'
  }
];


