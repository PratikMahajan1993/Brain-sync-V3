# RAG Performance Metrics Documentation

## Overview
The RAG Test Dashboard tracks detailed performance metrics for each retrieval strategy to help evaluate and compare different RAG approaches.

## Current Relevance Calculation

The relevance percentage is calculated from **retrieved context quality**, not the final AI response quality. Here's how each strategy calculates relevance:

### Strategy 1: Simple File Search
- **Source**: `SimpleFileSearchService.ts`
- **Calculation**: Frequency-based keyword matching
  ```typescript
  titleMatches = count of query matches in title
  summaryMatches = count of query matches in summary
  relevanceScore = (titleMatches × 2 + summaryMatches) / 10
  ```
- **Range**: 0.0 - 1.0 (clamped)
- **Meaning**: How well keywords appear in file title/summary

### Strategy 2: File-Level Hybrid Search
- **Source**: `ContextAssemblyService` with agent type `'synapse'`
- **Calculation**: Uses `search_knowledge_files_hybrid` function
- **Components**:
  - Vector similarity (semantic match)
  - Keyword matching (BM25/ts_rank)
  - Recency factor
- **Range**: 0.0 - 1.0
- **Meaning**: Semantic relevance + keyword matching

### Strategy 3: Chunk-Level Optimized
- **Source**: `ContextAssemblyService` with agent type `'other'`
- **Calculation**: Uses `search_knowledge_hybrid_optimized` function
- **Components**:
  - Small embedding ANN search (1024-dim)
  - Keyword matching
  - Recency factor
- **Range**: 0.0 - 1.0
- **Meaning**: Optimized hybrid search on chunks

### Strategy 4: Chunk-Level Advanced
- **Source**: Direct call to `search_knowledge_hybrid_advanced`
- **Calculation**: Advanced hybrid search with multiple components
  ```typescript
  combined_score = (
    semantic_score × 0.6 +
    keyword_score × 0.3 +
    recency_score × 0.1
  )
  ```
- **Components**:
  - `semantic_score`: Cosine similarity with full embeddings (3072-dim)
  - `keyword_score`: BM25 keyword matching
  - `recency_score`: Exponential decay based on file age
- **Range**: 0.0 - 1.0
- **Meaning**: Most comprehensive relevance calculation

### Relevance Score Calculation in Dashboard
```typescript
// For each retrieved item, extract relevance score
relevanceScores = items.map(item => item.relevance_score || 0)

// Calculate average
averageRelevance = relevanceScores.reduce((a, b) => a + b, 0) / relevanceScores.length

// Convert to percentage
averageRelevanceScore = averageRelevance * 100
```

## Performance Metrics Collected

Each strategy tracks:

| Metric | Description | Source |
|--------|-------------|--------|
| `contextRetrievalTime` | Time to fetch and process context | Performance.now() timing |
| `aiResponseTime` | Time to generate AI response | Performance.now() timing |
| `totalTime` | Context + AI time | Sum of above |
| `chunksRetrieved` | Number of chunks returned | From RAG search results |
| `filesRetrieved` | Number of files returned | From RAG search results |
| `itemsRetrieved` | Total items (chunks + files) | `chunksRetrieved + filesRetrieved` |
| `relevanceScores` | Array of all relevance scores | From retrieved items |
| `averageRelevanceScore` | Mean relevance (0.0-1.0) | Calculated from array |
| `averageRelevancePercentage` | Display format | `averageRelevanceScore × 100` |
| `tokenCount` | Estimated tokens used | `responseLength / 4` |
| `responseLength` | Response text length | Characters |

## How "Most Efficient" is Calculated

```typescript
efficiency = averageRelevanceScore / (totalTime / 1000)
```

This measures **relevance per second** - the strategy that delivers the best relevance in the shortest time.

## Limitations of Current Approach

### 1. Only Measures Retrieval Quality
- Relevance reflects how well documents were retrieved
- Does NOT measure final AI response quality
- May not correlate with actual answer correctness

### 2. No Semantic Response Evaluation
- No assessment of whether the AI's answer is:
  - Factually accurate
  - Relevant to the query
  - Well-structured
  - Complete

### 3. Different Scoring Scales
- Simple File Search: Keyword frequency (0-1)
- Hybrid/Advanced: Combined semantic+keyword+recency (0-1)
- Scales may not be directly comparable

## Recommended Improvements

### Option 1: Add Response Quality Metrics
Track additional metrics about the AI response itself:

```typescript
interface ResponseQualityMetrics {
  // Retrieval Quality
  retrievalRelevance: number;        // Current metric
  retrievalQuality: number;          // Context usefulness

  // Response Quality (NEW)
  responseRelevance: number;         // How well AI answered the question
  responseCompleteness: number;       // How complete the answer is
  responseAccuracy: number;          // Factual correctness
  contextUtilization: number;    // How well AI used the context

  // Combined Quality Score
  overallQuality: number;            // Weighted average
}
```

### Option 2: LLM-Based Evaluation
Use a second LLM call to evaluate response quality:

```typescript
async function evaluateResponse(query: string, response: string, context: string) {
  const evaluationPrompt = `
    Evaluate this AI response:

    Query: ${query}
    Context provided: ${context}
    Response: ${response}

    Rate 0-1 for:
    1. Relevance (answers the query?)
    2. Completeness (covers all aspects?)
    3. Accuracy (factually correct?)
  `;

  // Call LLM for evaluation
  return evaluationScores;
}
```

### Option 3: Hybrid Evaluation Metrics
Combine retrieval quality with response indicators:

```typescript
interface EnhancedMetrics {
  // Retrieval
  itemsRetrieved: number;
  averageRetrievalRelevance: number;

  // Response Characteristics
  responseLength: number;
  uniqueTermsInResponse: number;
  contextTermsUsed: number;
  responseToQueryRatio: number;       // Response relevance to query

  // Quality Score
  estimatedQuality: number;          // Combined metric
}
```

### Option 4: User Feedback Integration
Allow users to rate responses:

```typescript
interface UserFeedback {
  responseQuality: number;    // 1-5 star rating
  helpfulness: number;        // 1-5
  accuracy: number;           // 1-5
}
```

## Testing the Current Metrics

To see the current relevance calculation in action:

1. Open browser DevTools console
2. Send a query to the RAG test
3. Look for `[Metrics]` logs that show:
   - Items retrieved count
   - Raw relevance scores array
   - Average relevance percentage
   - Timing breakdown

Example log:
```
[Metrics] simple-file: {
  itemsRetrieved: 3,
  relevanceScores: [0.800, 0.600, 0.400],
  averageRelevance: "60.0%",
  contextTime: "389ms",
  aiTime: "1921ms",
  totalTime: "2311ms"
}
```

## Best Practices for Interpreting Metrics

1. **Items Retrieved = 0**:
   - Query may not match any knowledge base content
   - Expected baseline when no matches

2. **Average Relevance < 50%**:
   - Weak semantic/keyword match
   - May indicate poor document quality or query specificity

3. **Average Relevance > 80%**:
   - Strong match between query and context
   - High quality retrieval

4. **Total Time comparison**:
   - Consider trade-off: Fast vs Accurate
   - "Most Efficient" balances both

5. **Response Length variation**:
   - Longer responses may be more complete
   - But also slower and token-costly

## Future Enhancements

1. ✅ Track retrieval metrics (current)
2. ⏳ Add response quality evaluation
3. ⏳ Implement LLM-based response scoring
4. ⏳ Add user feedback mechanisms
5. ⏳ Create automated test suite
6. ⏳ Add confidence intervals for metrics
7. ⏳ Implement A/B testing framework






