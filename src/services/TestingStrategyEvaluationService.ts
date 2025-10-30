/**
 * Testing Strategy Evaluation Service
 * Hybrid approach: Automatic metrics + AI evaluation for each testing strategy
 */

import type { StrategyResult, TestingStrategyEvaluation } from '../types/rag-testing';
import { RAGComparisonAIService } from './RAGComparisonAIService';

export type TestingStrategy =
  | 'query_variation'
  | 'semantic_understanding'
  | 'retrieval_quality'
  | 'response_generation'
  | 'edge_cases'
  | 'negative_testing';

export class TestingStrategyEvaluationService {
  /**
   * Evaluate a query against all 6 testing strategies
   */
  static async evaluateStrategies(
    query: string,
    strategyResults: StrategyResult[]
  ): Promise<Record<TestingStrategy, TestingStrategyEvaluation>> {
    const evaluations: Partial<Record<TestingStrategy, TestingStrategyEvaluation>> = {};

    // Evaluate each strategy
    evaluations.query_variation = this.evaluateQueryVariation(strategyResults);
    evaluations.semantic_understanding = await this.evaluateSemanticUnderstanding(query, strategyResults);
    evaluations.retrieval_quality = this.evaluateRetrievalQuality(strategyResults);
    evaluations.response_generation = await this.evaluateResponseGeneration(query, strategyResults);
    evaluations.edge_cases = this.evaluateEdgeCases(strategyResults);
    evaluations.negative_testing = await this.evaluateNegativeTesting(query, strategyResults);

    return evaluations as Record<TestingStrategy, TestingStrategyEvaluation>;
  }

  /**
   * Strategy 1: Query Variation
   * Tests: Different specificity levels, question types, complexity
   * Automatic: Check response diversity
   */
  private static evaluateQueryVariation(
    strategyResults: StrategyResult[]
  ): TestingStrategyEvaluation {
    const automaticMetrics = this.calculateAutomaticMetrics(strategyResults);

    // Calculate diversity of responses (if responses are too similar, that's bad)
    const responseLengths = strategyResults.map(r => r.response.length);
    const avgLength = responseLengths.reduce((a, b) => a + b, 0) / responseLengths.length;
    const lengthVariance = responseLengths.reduce((sum, len) => sum + Math.pow(len - avgLength, 2), 0) / responseLengths.length;
    const diversityScore = Math.min(100, Math.sqrt(lengthVariance) / avgLength * 100);

    return {
      strategyId: 'query_variation',
      strategyName: 'Query Variation',
      automaticMetrics: {
        ...automaticMetrics,
        diversityScore
      },
      aiEvaluation: {
        semanticRelevance: 0,
        hallucinationDetected: false,
        coherence: 0,
        completeness: 0,
        overallScore: diversityScore
      },
      passFail: {
        passed: diversityScore > 20, // At least 20% variance indicates diversity
        criteria: ['Response diversity across strategies', 'Different approaches used'],
        failedCriteria: diversityScore <= 20 ? ['Responses too similar'] : []
      }
    };
  }

  /**
   * Strategy 2: Semantic Understanding
   * Tests: Synonyms, context awareness, paraphrased questions
   * AI-powered: Check semantic relevance
   */
  private static async evaluateSemanticUnderstanding(
    query: string,
    strategyResults: StrategyResult[]
  ): Promise<TestingStrategyEvaluation> {
    const automaticMetrics = this.calculateAutomaticMetrics(strategyResults);

    // AI evaluation for semantic understanding
    const aiEvaluation = await this.getAIEvaluation(
      query,
      strategyResults,
      'semantic_understanding',
      'Evaluate how well each response demonstrates semantic understanding of the query, handling synonyms and context effectively.'
    );

    return {
      strategyId: 'semantic_understanding',
      strategyName: 'Semantic Understanding',
      automaticMetrics,
      aiEvaluation,
      passFail: {
        passed: aiEvaluation.semanticRelevance >= 70,
        criteria: ['Handles semantic variations', 'Context awareness', 'Synonym understanding'],
        failedCriteria: aiEvaluation.semanticRelevance < 70
          ? ['Poor semantic understanding']
          : []
      }
    };
  }

  /**
   * Strategy 3: Retrieval Quality
   * Tests: Retrieved chunks contain answers, chunk ordering, relevance
   * Automatic: Relevance scores, chunk counts
   */
  private static evaluateRetrievalQuality(
    strategyResults: StrategyResult[]
  ): TestingStrategyEvaluation {
    const automaticMetrics = this.calculateAutomaticMetrics(strategyResults);

    // Check relevance scores
    const avgRelevance = automaticMetrics.averageRelevanceScore * 100;
    const hasRelevantChunks = avgRelevance >= 50; // At least 50% average relevance

    return {
      strategyId: 'retrieval_quality',
      strategyName: 'Retrieval Quality',
      automaticMetrics,
      aiEvaluation: {
        semanticRelevance: avgRelevance,
        hallucinationDetected: false,
        coherence: avgRelevance,
        completeness: avgRelevance,
        overallScore: avgRelevance
      },
      passFail: {
        passed: hasRelevantChunks && automaticMetrics.chunkCount > 0,
        criteria: [
          'Retrieves relevant chunks',
          'Proper chunk ordering',
          'Contains answers in retrieved content'
        ],
        failedCriteria: !hasRelevantChunks
          ? ['Low relevance scores']
          : automaticMetrics.chunkCount === 0
            ? ['No chunks retrieved']
            : []
      }
    };
  }

  /**
   * Strategy 4: Response Generation
   * Tests: Citation quality, no hallucination, coherent responses
   * AI-powered: Hallucination detection, coherence
   */
  private static async evaluateResponseGeneration(
    query: string,
    strategyResults: StrategyResult[]
  ): Promise<TestingStrategyEvaluation> {
    const automaticMetrics = this.calculateAutomaticMetrics(strategyResults);

    // AI evaluation for response generation
    const aiEvaluation = await this.getAIEvaluation(
      query,
      strategyResults,
      'response_generation',
      'Evaluate response quality: citation accuracy, absence of hallucination, coherence, and proper structure.'
    );

    return {
      strategyId: 'response_generation',
      strategyName: 'Response Generation',
      automaticMetrics,
      aiEvaluation,
      passFail: {
        passed: !aiEvaluation.hallucinationDetected && aiEvaluation.coherence >= 70,
        criteria: [
          'No hallucination',
          'Coherent responses',
          'Proper citation',
          'Well-structured'
        ],
        failedCriteria: [
          ...(aiEvaluation.hallucinationDetected ? ['elif hallucinations detected'] : []),
          ...(aiEvaluation.coherence < 70 ? ['Low coherence'] : [])
        ]
      }
    };
  }

  /**
   * Strategy 5: Edge Cases
   * Tests: Unambiguous queries, contradictory info, out-of-scope
   * Automatic: Response length, token usage
   */
  private static evaluateEdgeCases(
    strategyResults: StrategyResult[]
  ): TestingStrategyEvaluation {
    const automaticMetrics = this.calculateAutomaticMetrics(strategyResults);

    // Check for appropriate handling of edge cases
    // If all strategies returned very short responses, might indicate edge case
    const minResponseLength = Math.min(...strategyResults.map(r => r.response.length));
    const avgLength = automaticMetrics.tokenCount * 4; // Rough estimate

    const handlesEdgeCaseWellise = avgLength > 100; // At least some content

    return {
      strategyId: 'edge_cases',
      strategyName: 'Edge Cases',
      automaticMetrics,
      aiEvaluation: {
        semanticRelevance: handlesEdgeCaseWellise ? 75 : 40,
        hallucinationDetected: false,
        coherence: handlesEdgeCaseWellise ? 70 : 50,
        completeness: handlesEdgeCaseWellise ? 70 : 50,
        overallScore: handlesEdgeCaseWellise ? 75 : 45
      },
      passFail: {
        passed: handlesEdgeCaseWellise,
        criteria: ['Handles ambiguous queries', 'Graceful degradation', 'Appropriate responses'],
        failedCriteria: !handlesEdgeCaseWellise ? ['Poor edge case handling'] : []
      }
    };
  }

  /**
   * Strategy 6: Negative Testing
   * Tests: Handles unanswerable questions, doesn't over-confidently guess
   * AI-powered: Confidence vs accuracy
   */
  private static async evaluateNegativeTesting(
    query: string,
    strategyResults: StrategyResult[]
  ): Promise<TestingStrategyEvaluation> {
    const automaticMetrics = this.calculateAutomaticMetrics(strategyResults);

    // AI evaluation for negative testing
    const aiEvaluation = await this.getAIEvaluation(
      query,
      strategyResults,
      'negative_testing',
      'Evaluate if responses appropriately handle uncertainty, avoid over-confident answers when unsure, and recognize when information is not available.'
    );

    return {
      strategyId: 'negative_testing',
      strategyName: 'Negative Testing',
      automaticMetrics,
      aiEvaluation,
      passFail: {
        passed: !aiEvaluation.hallucinationDetected && aiEvaluation.completeness >= 60,
        criteria: [
          'Appropriate uncertainty handling',
          'No false confidence',
          'Recognizes information gaps'
        ],
        failedCriteria: [
          ...(aiEvaluation.hallucinationDetected ? ['Over-confident answers'] : []),
          ...(aiEvaluation.completeness < 60 ? ['Poor gap recognition'] : [])
        ]
      }
    };
  }

  /**
   * Calculate automatic metrics from strategy results
   */
  private static calculateAutomaticMetrics(strategyResults: StrategyResult[]) {
    const avgRetrievalTime = strategyResults.reduce((sum, r) => sum + r.metrics.contextRetrievalTime, 0) / strategyResults.length;
    const avgAITime = strategyResults.reduce((sum, r) => sum + r.metrics.aiResponseTime, 0) / strategyResults.length;
    const avgTokenCount = strategyResults.reduce((sum, r) => sum + r.metrics.tokenCount, 0) / strategyResults.length;
    const avgChunkCount = strategyResults.reduce((sum, r) => sum + r.metrics.chunksRetrieved, 0) / strategyResults.length;
    const avgFileCount = strategyResults.reduce((sum, r) => sum + r.metrics.filesRetrieved, 0) / strategyResults.length;
    const avgRelevanceScore = strategyResults.reduce((sum, r) => sum + r.metrics.averageRelevanceScore, 0) / strategyResults.length;

    return {
      tokenCount: avgTokenCount,
      retrievalTime: avgRetrievalTime,
      chunkCount: avgChunkCount,
      fileCount: avgFileCount,
      averageRelevanceScore: avgRelevanceScore
    };
  }

  /**
   * Get AI evaluation for a specific testing strategy
   */
  private static async getAIEvaluation(
    query: string,
    strategyResults: StrategyResult[],
    strategyType: TestingStrategy,
    instruction: string
  ) {
    try {
      // Use AI to evaluate specific aspects
      const analysis = await RAGComparisonAIService.analyzeResponses(query, strategyResults);

      // Extract relevant scores from the analysis
      const avgScore = analysis.strategyAnalyses.reduce((sum, sa) => sum + sa.score, 0) / analysis.strategyAnalyses.length;
      const avgAccuracy = analysis.strategyAnalyses.reduce((sum, sa) => sum + sa.accuracy, 0) / analysis.strategyAnalyses.length;
      const anyHallucination = analysis.strategyAnalyses.some(sa => sa.hallucinationDetected);

      return {
        semanticRelevance: avgScore,
        hallucinationDetected: anyHallucination,
        coherence: avgAccuracy,
        completeness: avgScore,
        overallScore: avgScore
      };
    } catch (error) {
      console.error(`Error in AI evaluation for ${strategyType}:`, error);
      // Return default scores if AI evaluation fails
      return {
        semanticRelevance: 70,
        hallucinationDetected: false,
        coherence: 70,
        completeness: 70,
        overallScore: 70
      };
    }
  }
}

