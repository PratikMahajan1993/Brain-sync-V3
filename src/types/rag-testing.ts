/**
 * Type definitions for RAG Testing System
 */

export interface RAGTestResult {
  id: string;
  projectId: string;
  queryText: string;
  queryCategory: string;
  querySubcategory?: string;
  testTimestamp: Date;
  strategyResults: StrategyResult[];
  aiComparisonAnalysis: ComparisonAnalysis;
  createdBy?: string;
  createdAt: Date;
}

export interface StrategyResult {
  strategyId: string;
  strategyName: string;
  response: string;
  metrics: {
    contextRetrievalTime: number;
    aiResponseTime: number;
    totalTime: number;
    chunksRetrieved: number;
    filesRetrieved: number;
    relevanceScores: number[];
    averageRelevanceScore: number;
    tokenCount: number;
    responseLength: number;
  };
  retrievedContext: {
    chunks?: any[];
    files?: any[];
  };
}

export interface ComparisonAnalysis {
  winner: {
    strategyId: string;
    strategyName: string;
    score: number;
  };
  strategyAnalyses: StrategyAnalysis[];
  overallFindings: string;
  timestamp: Date;
}

export interface StrategyAnalysis {
  strategyId: string;
  strategyName: string;
  score: number;
  accuracy: number;
  relevance: number;
  hallucinationDetected: boolean;
  responseQuality: number;
  strengths: string[];
  weaknesses: string[];
  detailedAnalysis: string;
}

export interface QueryLibraryItem {
  id: string;
  projectId: string;
  queryText: string;
  category: string;
  subcategory?: string;
  isPredefined: boolean;
  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface QueryCategory {
  id: string;
  name: string;
  subcategories: QuerySubcategory[];
}

export interface QuerySubcategory {
  id: string;
  name: string;
  queries: string[];
}

export interface TestingStrategyEvaluation {
  strategyId: string;
  strategyName: string;
  automaticMetrics: {
    tokenCount: number;
    retrievalTime: number;
    chunkCount: number;
    fileCount: number;
    averageRelevanceScore: number;
  };
  aiEvaluation: {
    semanticRelevance: number;
    hallucinationDetected: boolean;
    coherence: number;
    completeness: number;
    overallScore: number;
  };
  passFail: {
    passed: boolean;
    criteria: string[];
    failedCriteria: string[];
  };
}

export interface RAGTestSession {
  id: string;
  projectId: string;
  selectedQuery: string;
  category: string;
  subcategory?: string;
  status: 'idle' | 'running' | 'completed' | 'error';
  results?: RAGTestResult;
  startedAt?: Date;
  completedAt?: Date;
  error?: string;
}

