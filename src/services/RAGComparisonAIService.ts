/**
 * RAG Comparison AI Service
 * Uses gemini-2.5-pro to analyze and compare RAG strategy responses
 */

import type { ComparisonAnalysis, StrategyResult } from '../types/rag-testing';

interface ComparisonInput {
  query: string;
  strategyResults: StrategyResult[];
}

export class RAGComparisonAIService {
  private static readonly MODEL_PRO = 'gemini-2.5-pro';
  private static readonly API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
  private static readonly MAX_TOKENS = 15000;
  private static readonly TEMPERATURE = 0.3;

  /**
   * Get Gemini API key
   */
  private static getApiKey(): string {
    const key = import.meta.env.VITE_GEMINI_API_KEY as string;
    if (!key) throw new Error('Gemini API key not found (VITE_GEMINI_API_KEY)');
    return key;
  }

  /**
   * Analyze multiple RAG strategy responses and determine the best one
   */
  static async analyzeResponses(
    query: string,
    strategyResults: StrategyResult[]
  ): Promise<ComparisonAnalysis> {
    try {
      const key = this.getApiKey();
      const url = `${this.API_BASE}/${this.MODEL_PRO}:generateContent?key=${key}`;

      // Build comprehensive prompt with all strategy responses
      const prompt = this.buildAnalysisPrompt(query, strategyResults);

      const body = {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: this.TEMPERATURE,
          max_output_tokens: this.MAX_TOKENS,
          response_mime_type: 'application/json'
        }
      };

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Gemini API error: ${response.status} ${response.statusText} - ${errorText}`);
      }

      const data = await response.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!text) {
        throw new Error('Gemini returned empty response');
      }

      // Parse JSON response
      let analysis: ComparisonAnalysis;
      try {
        analysis = JSON.parse(text);
      } catch (parseError) {
        // Try to extract JSON from markdown code blocks if present
        const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/) || text.match(/```\s*([\s\S]*?)\s*```/);
        if (jsonMatch) {
          analysis = JSON.parse(jsonMatch[1]);
        } else {
          throw new Error('Failed to parse AI response as JSON');
        }
      }

      // Validate and add timestamp
      analysis.timestamp = new Date();

      return analysis;
    } catch (error) {
      console.error('Error in RAGComparisonAIService:', error);
      throw error;
    }
  }

  /**
   * Build comprehensive analysis prompt
   */
  private static buildAnalysisPrompt(query: string, strategyResults: StrategyResult[]): string {
    // Build strategy summaries with metrics
    const strategySummaries = strategyResults.map((result, index) => {
      const metrics = result.metrics;
      return `
### Strategy ${index + 1}: ${result.strategyName}
- Response Time: ${metrics.contextRetrievalTime.toFixed(0)}ms (retrieval) + ${metrics.aiResponseTime.toFixed(0)}ms (AI) = ${metrics.totalTime.toFixed(0)}ms total
- Items Retrieved: ${metrics.chunksRetrieved + metrics.filesRetrieved} (${metrics.chunksRetrieved} chunks, ${metrics.filesRetrieved} files)
- Average Relevance Score: ${(metrics.averageRelevanceScore * 100).toFixed(1)}%
- Token Count: ${metrics.tokenCount}
- Response Length: ${metrics.responseLength} characters

Response:
${result.response}
`;
    }).join('\n---\n');

    return `You are an expert AI evaluator specializing in RAG (Retrieval-Augmented Generation) systems. Your task is to analyze and compare multiple RAG strategy responses to the same query.

## User Query
"${query}"

## RAG Strategy Responses
${strategySummaries}

## Evaluation Instructions

For each strategy, evaluate:
1. **Accuracy**: Is the information correct and factually consistent with typical knowledge?
2. **Relevance**: How well does the response address the specific query?
3. **Hallucination**: Does the response invent or misstate information?
4. **Response Quality**: Completeness, coherence, and usefulness
5. **Overall Score**: Combined weighted score (0-100)

**Scoring Guidelines**:
- Accuracy (25%): Based on factual correctness
- Relevance (30%): How well it answers the query
- Absence of Hallucination (20%): Penalize heavily for made-up information
- Response Quality (25%): Completeness and coherence

## Output Format

You MUST respond with valid JSON in this exact structure:

\`\`\`json
{
  "winner": {
    "strategyId": "chunk-advanced",
    "strategyName": "Strategy Name",
    "score": 85.5
  },
  "strategyAnalyses": [
    {
      "strategyId": "simple-file",
      "strategyName": "Simple File Search",
      "score": 72.3,
      "accuracy": 78,
      "relevance": 65,
      "hallucinationDetected": false,
      "responseQuality": 75,
      "strengths": [
        "Fast response time",
        "Clear explanation"
      ],
      "weaknesses": [
        "Limited detail on technical aspects",
        "Missing some relevant context"
      ],
      "detailedAnalysis": "The response provides a basic explanation but lacks depth. While accurate, it misses important technical details that would better answer the query. The fast response time is a strength, but more comprehensive information would improve its value."
    },
    {
      "strategyId": "file-hybrid",
      "strategyName": "File Level Hybrid",
      "score": 81.5,
      "accuracy": 85,
      "relevance": 75,
      "hallucinationDetected": false,
      "responseQuality": 85,
      "strengths": [
        "Good balance of speed and quality",
        "Well-structured response"
      ],
      "weaknesses": [
        "Could be more specific on implementation details"
      ],
      "detailedAnalysis": "This strategy provides a solid answer with good relevance. The hybrid approach allows for both semantic and keyword matching, resulting in a comprehensive response. Accuracy is high, and the response is well-organized."
    },
    {
      "strategyId": "chunk-optimized",
      "strategyName": "Chunk Optimized",
      "score": 83.2,
      "accuracy": 88,
      "relevance": 80,
      "hallucinationDetected": false,
      "responseQuality": 82,
      "strengths": [
        "Strong semantic understanding",
        "Good technical depth"
      ],
      "weaknesses": [
        "Slightly longer response time"
      ],
      "detailedAnalysis": "The chunk-level optimized search provides strong semantic matching, leading to high accuracy and good relevance. The response demonstrates good understanding of the technical aspects. While slightly slower than simpler strategies, the depth of information justifies the trade-off."
    },
    {
      "strategyId": "chunk-advanced",
      "strategyName": "Chunk Advanced",
      "score": 88.7,
      "accuracy": 92,
      "relevance": 88,
      "hallucinationDetected": false,
      "responseQuality": 87,
      "strengths": [
        "Excellent accuracy and detail",
        "Comprehensive answer with evidence",
        "Best relevance to the query"
      ],
      "weaknesses": [
        "Longest response time"
      ],
      "detailedAnalysis": "The advanced chunk search delivers the most comprehensive and accurate response. The multi-step retrieval process (ANN search + reranking) combines with BM25 keyword search to provide both semantic understanding and precise keyword matching. The response thoroughly addresses the query with high accuracy and strong relevance."
    }
  ],
  "overallFindings": "The advanced chunk search strategy (Chunk Advanced) performed best overall with a score of 88.7. It excelled in accuracy (92), relevance (88), and response quality (87) by leveraging its sophisticated hybrid search approach. While it had the longest response time, the comprehensive and accurate information provided justifies the trade-off. All strategies avoided hallucination, maintaining high quality across the board. The chunk-level strategies generally outperformed file-level approaches due to their ability to retrieve more precise information segments."
}
\`\`\`

**Critical**:
- Return ONLY valid JSON, no additional text
- Ensure all strategy IDs match exactly: "simple-file", "file-hybrid", "chunk-optimized", "chunk-advanced"
- Be thorough in your evaluation - consider all aspects
- Score strictly - a perfect answer should score 95+, good answers 75-85, mediocre 60-75, poor <60`;
  }
}

