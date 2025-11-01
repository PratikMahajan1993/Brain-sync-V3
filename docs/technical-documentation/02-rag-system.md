# Brain Sync - RAG System Documentation

## Overview

Retrieval-Augmented Generation (RAG) is a core feature of Brain Sync that enhances AI agent responses with relevant knowledge from the project's knowledge base. The system uses vector embeddings, hybrid search strategies, and intelligent context assembly to provide accurate, context-aware AI responses.

## Architecture

### Components

1. **Embedding Generation**: Converts text to vector embeddings using Gemini Embedding API
2. **Vector Storage**: Stores embeddings in PostgreSQL with pgvector extension
3. **Search Strategies**: Multiple retrieval methods optimized for different use cases
4. **Context Assembly**: Intelligently combines retrieved knowledge with conversation history
5. **AI Integration**: Feeds assembled context to AI models for generation

## Embedding Model

### Model Details
- **Model**: `gemini-embedding-001`
- **Provider**: Google Gemini API
- **Dimensions**: 3072 (full), 1024 (small/optimized)
- **Task Types**:
  - `RETRIEVAL_DOCUMENT`: For indexing knowledge chunks
  - `RETRIEVAL_QUERY`: For query embeddings

### Embedding Generation Service

**Location**: `src/services/EmbeddingService.ts`

**Key Methods**:
- `generateEmbedding(text, options)`: Generate embedding for single text
- `generateEmbeddings(texts, options)`: Batch processing for multiple texts
- `generateChunkEmbedding(content, metadata)`: Generate embedding for knowledge chunk
- `calculateSimilarity(embedding1, embedding2)`: Cosine similarity calculation

**Features**:
- Automatic dimension handling (full 3072-dim, derives 1024-dim small)
- Content preprocessing with metadata
- Batch processing for efficiency
- Token count estimation

## Search Strategies

Brain Sync implements multiple RAG search strategies optimized for different scenarios:

### Strategy 1: Simple File Search

**Purpose**: Fast keyword-based file matching
**Location**: `src/services/SimpleFileSearchService.ts`
**Use Case**: Quick file discovery when semantic search is not critical

**How it Works**:
1. Searches knowledge files by title and summary
2. Uses keyword frequency matching
3. Calculates relevance based on keyword matches in title (weight: 2x) and summary (weight: 1x)
4. Formula: `(titleMatches × 2 + summaryMatches) / 10`

**Performance**:
- Fastest retrieval time
- No embedding generation required
- Suitable for simple keyword queries

### Strategy 2: File-Level Hybrid Search

**Purpose**: Document-level semantic search with keyword enhancement
**Location**: `ContextAssemblyService` with `agentType: 'synapse'`
**Database Function**: `search_knowledge_files_hybrid`

**How it Works**:
1. Generates query embedding (3072-dim full, 1024-dim small)
2. Uses Approximate Nearest Neighbor (ANN) search on file-level embeddings
3. Combines vector similarity with keyword matching (BM25/ts_rank)
4. Applies recency factor for freshness
5. Returns complete file summaries

**Components**:
- **Semantic Score**: Vector cosine similarity on file embeddings
- **Keyword Score**: BM25 text search ranking
- **Recency Score**: Exponential decay based on file age

**Use Case**: Synapse agent for high-level document analysis

### Strategy 3: Chunk-Level Optimized

**Purpose**: Fast, efficient chunk-level retrieval
**Location**: `ContextAssemblyService` with `agentType: 'other'`
**Database Function**: `search_knowledge_hybrid_optimized`

**How it Works**:
1. Generates dual-track query embeddings (3072-dim full, 1024-dim small)
2. Uses ANN search on small embeddings (1024-dim) for fast approximate search
3. Combines with keyword matching for hybrid approach
4. Applies recency weighting
5. Returns relevant chunks with metadata

**Performance Optimizations**:
- Uses small embeddings (1024-dim) for ANN to stay within pgvector's 2000-dim limit
- Fast approximate search with reranking
- Caching support via `SearchCacheService`

**Use Case**: Standard AI agents for precise content retrieval

### Strategy 4: Chunk-Level Advanced

**Purpose**: Most comprehensive and accurate retrieval
**Location**: Direct RPC call to `search_knowledge_hybrid_advanced`
**Database Function**: `search_knowledge_hybrid_advanced`

**How it Works**:
1. Generates full (3072-dim) and small (1024-dim) query embeddings
2. Performs ANN search on small embeddings (ANN_K candidates)
3. Reranks candidates using full embedding cosine similarity
4. Combines multiple scoring factors:
   ```typescript
   combined_score = (
     semantic_score × 0.6 +
     keyword_score × 0.3 +
     recency_score × 0.1
   )
   ```
5. Returns top-K most relevant chunks

**Scoring Components**:
- **Semantic Score (60%)**: Cosine similarity with full 3072-dim embeddings
- **Keyword Score (30%)**: BM25 keyword matching
- **Recency Score (10%)**: Exponential decay based on chunk age

**Use Case**: High-accuracy queries requiring best possible retrieval

## Database Functions

### Vector Search Functions

#### `search_knowledge_chunks`
- **Input**: Query embedding (1536-dim), project ID, similarity threshold, max results
- **Output**: Chunk ID, file ID, content, similarity score, metadata
- **Method**: Direct vector cosine similarity search
- **Performance**: Full table scan with vector comparison

#### `search_knowledge_files_hybrid`
- **Input**: Query embeddings (full + small), project ID, thresholds
- **Output**: File IDs with hybrid scores
- **Method**: File-level hybrid search (semantic + keyword + recency)
- **Use**: Synapse agent file-level analysis

#### `search_knowledge_hybrid_optimized`
- **Input**: Query text, small embedding, project ID, weights, thresholds
- **Output**: Chunks with combined scores
- **Method**: Optimized hybrid search on chunks using small embeddings
- **Performance**: Fast ANN on 1024-dim, avoids pgvector 2000-dim limit
- **Use**: Standard AI agents

#### `search_knowledge_hybrid_advanced`
- **Input**: Query text, full + small embeddings, project ID, weights, thresholds, ANN_K, final_K
- **Output**: Top-K chunks with detailed scoring breakdown
- **Method**: Advanced hybrid with ANN + reranking + multi-factor scoring
- **Performance**: Best accuracy, moderate speed
- **Use**: High-precision queries

## Context Assembly Service

**Location**: `src/services/ContextAssemblyService.ts`

### Purpose
Intelligently assembles context from multiple sources for AI agents.

### Context Sources

1. **Knowledge Context**
   - Retrieved from knowledge base via RAG search
   - Agent-specific search strategy
   - Relevance filtering

2. **Conversation Context**
   - Recent messages from current conversation
   - Conversation summaries
   - Context window management

3. **Cross-Agent Context**
   - Insights from other AI agents in the project
   - Cross-agent references and mentions
   - Shared knowledge discovery

4. **Project Context**
   - Project name and description
   - Mission statement
   - High-level goals

### Context Assembly Process

1. **Query Embedding Generation**
   - Generate embeddings for user query
   - Dual-track: full (3072-dim) and small (1024-dim)

2. **Knowledge Retrieval**
   - Select strategy based on agent type
   - Execute search with relevance filtering
   - Cache results for performance

3. **Context Combination**
   - Combine all context sources
   - Sort by relevance score
   - Apply token limits

4. **Optimization**
   - Truncate if exceeds token budget
   - Preserve most relevant content
   - Format for AI consumption

### Agent-Specific Strategies

#### Synapse Agent
- **Strategy**: File-level hybrid search
- **Rationale**: Needs document-level overview for analysis
- **Context**: No conversation history, no cross-agent context
- **Focus**: Knowledge gaps, content relationships, optimization opportunities

#### Standard AI Agents
- **Strategy**: Chunk-level optimized search
- **Rationale**: Needs precise content for specific questions
- **Context**: Full conversation history, cross-agent insights
- **Focus**: Accurate answers with relevant knowledge

## Performance Optimizations

### Caching
- **Search Cache**: `SearchCacheService` caches chunk-level search results
- **Cache Key**: Based on query, project ID, and search parameters
- **Benefit**: Reduces database queries and embedding generation

### Vector Indexing
- **Index Type**: IVFFlat (Inverted File Index - Flat)
- **Index Location**: `knowledge_chunks.embedding` column
- **Configuration**: 100 lists for balance between speed and accuracy

### Batch Processing
- **Embedding Generation**: Processes in batches of 10
- **Chunk Processing**: Parallel batch execution
- **Database Updates**: Batch inserts for chunks and embeddings

### Performance Monitoring
- **Service**: `PerformanceMonitoringService`
- **Metrics Tracked**:
  - Context retrieval time
  - AI response time
  - Total time
  - Items retrieved
  - Relevance scores
- **Location**: `src/services/PerformanceMonitoringService.ts`

## RAG Flow Diagram

```
User Query
    ↓
Query Embedding Generation (Gemini Embedding API)
    ↓
Select Search Strategy (based on agent type)
    ↓
Execute Hybrid Search (Database RPC)
    ├─ ANN Search (1024-dim small embeddings)
    ├─ Keyword Matching (BM25)
    └─ Recency Scoring
    ↓
Retrieve Top-K Results
    ↓
Context Assembly
    ├─ Knowledge Sources (from RAG)
    ├─ Conversation History
    ├─ Cross-Agent Insights
    └─ Project Context
    ↓
Token Limit Optimization
    ↓
Format Context for AI
    ↓
AI Generation (Gemini 2.5 Flash)
    ↓
Response with Knowledge References
```

## Dual-Track Embedding System

Brain Sync uses a dual-track embedding approach:

### Full Embeddings (3072-dim)
- **Purpose**: High-precision similarity calculation
- **Storage**: `knowledge_chunks.embedding` (VECTOR(3072))
- **Use**: Reranking candidates, final similarity scoring

### Small Embeddings (1024-dim)
- **Purpose**: Fast approximate search
- **Storage**: `knowledge_chunks.embedding_small` (VECTOR(1024))
- **Use**: ANN search (stays within pgvector's 2000-dim limit)

### Generation Strategy
- Always generate full 3072-dim embedding
- Automatically derive 1024-dim by slicing first 1024 dimensions
- Store both for optimal performance

## Services Used

### Core Services
1. **EmbeddingService**: Embedding generation and similarity calculation
2. **ContextAssemblyService**: Context retrieval and assembly
3. **SimpleFileSearchService**: Keyword-based file search
4. **SearchCacheService**: Result caching

### Supporting Services
1. **PerformanceMonitoringService**: Performance tracking
2. **PerformanceTrackingService**: Detailed metrics logging
3. **KnowledgeProcessingService**: Knowledge file processing pipeline
4. **AICallService**: AI generation with RAG context

### Database Services
1. **Supabase Client**: Direct database access
2. **PostgreSQL Functions**: RPC calls for search operations
3. **pgvector Extension**: Vector operations

## Best Practices

### Query Optimization
- Keep queries specific and focused
- Use natural language for better semantic matching
- Include relevant keywords for hybrid search

### Knowledge Base Quality
- Ensure knowledge files are well-structured
- Use descriptive titles and summaries
- Add relevant tags for better categorization

### Performance Tuning
- Adjust `similarity_threshold` based on use case
- Tune `semantic_weight`, `keyword_weight`, `recency_weight` ratios
- Monitor cache hit rates

### Context Management
- Set appropriate `maxTokens` limits
- Balance context size vs. accuracy
- Monitor token usage per query

## Metrics and Monitoring

### Tracked Metrics
- **Retrieval Time**: Time to fetch and process context
- **AI Response Time**: Time to generate response
- **Total Time**: End-to-end latency
- **Items Retrieved**: Number of chunks/files found
- **Relevance Scores**: Quality of retrieved content
- **Token Count**: Estimated token usage

### Performance Targets
- Context retrieval: < 500ms (cached) or < 2000ms (uncached)
- AI response: < 3000ms (streaming)
- Total time: < 5000ms end-to-end

## Limitations and Future Enhancements

### Current Limitations
- Relevance scoring only measures retrieval quality, not response quality
- No semantic evaluation of final AI responses
- Different scoring scales across strategies may not be directly comparable

### Planned Enhancements
1. LLM-based response quality evaluation
2. User feedback integration
3. Automated test suite for RAG performance
4. A/B testing framework for strategy comparison
5. Confidence intervals for metrics
6. Response quality metrics (accuracy, completeness, relevance)

## Troubleshooting

### No Results Retrieved
- Check if knowledge files exist for the project
- Verify embeddings are generated (check `knowledge_chunks.embedding`)
- Lower `similarity_threshold` parameter
- Check query embedding generation

### Low Relevance Scores
- Improve knowledge base content quality
- Add more relevant knowledge files
- Adjust search weights (semantic vs. keyword)
- Use more specific queries

### Slow Performance
- Check vector indexes are created
- Enable caching for repeated queries
- Reduce `ANN_K` parameter for faster search
- Optimize database query plans

### Embedding Generation Failures
- Verify Gemini API key is valid
- Check API rate limits
- Ensure text is within token limits (8000 tokens)
- Verify network connectivity







