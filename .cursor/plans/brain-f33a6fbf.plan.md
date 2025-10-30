<!-- f33a6fbf-7b5b-441e-a83b-f8f33106c89b 1d0ae9ef-68fa-4f47-ba6c-67858faffc05 -->
# Brain Sync: RAG & Knowledge Ingestion Enhancement Plan

## Overview

This plan upgrades the RAG system with dual-track embeddings (3072 + 1024), advanced hybrid search (vector + BM25 + filters), multi-level deduplication, AI-powered semantic chunking, and comprehensive performance optimization.

**Timeline**: 2-3 weeks

**Complexity**: Medium

**Dependencies**: Existing dual-track embedding schema (already in DB)

---

## Phase 1: Embedding Consistency & Dual-Track Implementation (Week 1)

### 1.1 Fix EmbeddingService to Generate Both Embeddings

**Current Issue**: `EmbeddingService.ts` defaults to 3072 but doesn't generate the 1024-dim small embedding.

**Update**: `src/services/EmbeddingService.ts`

```typescript
// Update generateEmbedding to always return both full and small embeddings
static async generateEmbedding(
  text: string,
  options: EmbeddingOptions = {}
): Promise<EmbeddingResult> {
  const model = options.model || this.DEFAULT_MODEL;
  
  // Always generate full 3072-dim embedding
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:embedContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: `models/${model}`,
        content: { parts: [{ text: text.trim() }] },
        taskType: 'RETRIEVAL_DOCUMENT',
        outputDimensionality: 3072 // Explicitly request full dimensions
      })
    }
  );
  
  const data = await response.json();
  const fullEmbedding = data.embedding.values; // 3072-dim
  
  // Derive small embedding (first 1024 dimensions)
  const smallEmbedding = fullEmbedding.slice(0, 1024);
  
  return {
    embedding: fullEmbedding,
    embeddingSmall: smallEmbedding, // NEW: Return both
    dimensions: fullEmbedding.length,
    model,
    tokenCount: this.estimateTokenCount(text)
  };
}
```

**Key Changes**:

- Always generate 3072-dim embeddings
- Automatically derive 1024-dim small embeddings
- Update `EmbeddingResult` interface to include `embeddingSmall`
- Remove dimension parameter (always use 3072 + 1024 dual-track)

---

### 1.2 Update KnowledgeProcessingService to Store Both Embeddings

**Update**: `src/services/KnowledgeProcessingService.ts`

**Line 146**: Change default from 1536 to 3072:

```typescript
embedding_dimensions: 3072, // Updated from 1536
```

**Lines 250-280**: Update `generateChunkEmbeddings()`:

```typescript
private static async generateChunkEmbeddings(chunks: KnowledgeChunk[]): Promise<void> {
  for (const chunk of chunks) {
    try {
      // Generate dual-track embeddings
      const result = await EmbeddingService.generateChunkEmbedding(
        chunk.content,
        chunk.metadata || {}
      );
      
      // Store BOTH embeddings
      await supabase
        .from('knowledge_chunks')
        .update({
          embedding: result.embedding,        // 3072-dim
          embedding_small: result.embeddingSmall // 1024-dim
        })
        .eq('id', chunk.id);
      
    } catch (error) {
      console.error(`Failed to generate embeddings for chunk ${chunk.id}:`, error);
    }
  }
}
```

---

### 1.3 Update SynapseBootstrapService to Use Dual-Track

**Update**: `src/services/SynapseBootstrapService.ts` (lines 254-266)

```typescript
// Generate dual-track embeddings for bootstrap knowledge files
const embeddingResult = await EmbeddingService.generateEmbedding(fileData.currentContent);

await supabase
  .from('knowledge_files')
  .update({
    embedding: embeddingResult.embedding,           // 3072-dim
    embedding_small: embeddingResult.embeddingSmall, // 1024-dim
    embedding_dimensions: 3072,
    embedding_model: 'gemini-embedding-001'
  })
  .eq('id', file.id);
```

---

### 1.4 Update Edge Function to Store Both Embeddings

**Update**: `supabase/functions/process-file/index.ts`

Add dual-track embedding generation after chunk creation (around line 455):

```typescript
// Generate dual-track embeddings for each chunk
for (const chunk of chunks) {
  const embeddingResult = await generateEmbedding(chunk.content, geminiApiKey);
  
  await supabase
    .from('knowledge_chunks')
    .update({
      embedding: embeddingResult.embedding,           // 3072-dim
      embedding_small: embeddingResult.embeddingSmall // 1024-dim
    })
    .eq('id', chunkId);
}

// Helper function
async function generateEmbedding(text: string, apiKey: string) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'models/gemini-embedding-001',
        content: { parts: [{ text }] },
        outputDimensionality: 3072
      })
    }
  );
  
  const data = await response.json();
  const full = data.embedding.values;
  return { embedding: full, embeddingSmall: full.slice(0, 1024) };
}
```

---

## Phase 2: Advanced Hybrid Search Implementation (Week 1-2)

### 2.1 Add BM25 Full-Text Search Support

**Create Migration**: `supabase/migrations/add_bm25_search.sql`

```sql
-- Add tsvector column for full-text search on chunks
ALTER TABLE knowledge_chunks 
ADD COLUMN IF NOT EXISTS content_tsvector tsvector 
GENERATED ALWAYS AS (to_tsvector('english', content)) STORED;

-- Create GIN index for fast full-text search
CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_content_tsvector 
ON knowledge_chunks USING GIN(content_tsvector);

-- Add tsvector for knowledge files
ALTER TABLE knowledge_files 
ADD COLUMN IF NOT EXISTS content_tsvector tsvector 
GENERATED ALWAYS AS (to_tsvector('english', coalesce(title, '') || ' ' || coalesce(summary, '') || ' ' || coalesce(content, ''))) STORED;

-- Create GIN index for files
CREATE INDEX IF NOT EXISTS idx_knowledge_files_content_tsvector 
ON knowledge_files USING GIN(content_tsvector);
```

---

### 2.2 Create Advanced Hybrid Search Function

**Create Migration**: `supabase/migrations/create_hybrid_search_advanced.sql`

```sql
CREATE OR REPLACE FUNCTION search_knowledge_hybrid_advanced(
    query_text TEXT,
    query_embedding_full VECTOR(3072),
    query_embedding_small VECTOR(1024),
    project_id_param UUID,
    semantic_weight FLOAT DEFAULT 0.6,
    keyword_weight FLOAT DEFAULT 0.3,
    recency_weight FLOAT DEFAULT 0.1,
    similarity_threshold FLOAT DEFAULT 0.3,
    ann_k INTEGER DEFAULT 50,
    final_k INTEGER DEFAULT 10,
    file_types TEXT[] DEFAULT NULL,
    tags_filter TEXT[] DEFAULT NULL
)
RETURNS TABLE (
    chunk_id UUID,
    file_id UUID,
    content TEXT,
    title TEXT,
    semantic_score FLOAT,
    keyword_score FLOAT,
    recency_score FLOAT,
    combined_score FLOAT,
    rank INTEGER
) AS $$
BEGIN
    RETURN QUERY
    WITH 
    -- Step 1: ANN search on small embeddings (fast)
    ann_candidates AS (
        SELECT 
            kc.id,
            kc.knowledge_file_id,
            kc.content,
            kf.title,
            1 - (kc.embedding_small <=> query_embedding_small) as ann_similarity,
            kc.created_at
        FROM knowledge_chunks kc
        JOIN knowledge_files kf ON kc.knowledge_file_id = kf.id
        WHERE kf.project_id = project_id_param
            AND (file_types IS NULL OR kf.file_type = ANY(file_types))
            AND (tags_filter IS NULL OR kf.tags && tags_filter)
        ORDER BY kc.embedding_small <=> query_embedding_small
        LIMIT ann_k
    ),
    -- Step 2: Rerank with full embeddings (accurate)
    reranked AS (
        SELECT
            ac.id,
            ac.knowledge_file_id,
            ac.content,
            ac.title,
            1 - (kc.embedding <=> query_embedding_full) as semantic_sim,
            ac.created_at
        FROM ann_candidates ac
        JOIN knowledge_chunks kc ON ac.id = kc.id
    ),
    -- Step 3: BM25 keyword search
    keyword_search AS (
        SELECT
            kc.id,
            ts_rank(kc.content_tsvector, websearch_to_tsquery('english', query_text)) as bm25_score
        FROM knowledge_chunks kc
        WHERE kc.content_tsvector @@ websearch_to_tsquery('english', query_text)
            AND kc.id IN (SELECT id FROM reranked)
    ),
    -- Step 4: Combine scores
    scored AS (
        SELECT
            r.id as chunk_id,
            r.knowledge_file_id as file_id,
            r.content,
            r.title,
            r.semantic_sim as semantic_score,
            COALESCE(k.bm25_score, 0.0) as keyword_score,
            -- Recency score: normalize to 0-1 based on last 90 days
            GREATEST(0, 1 - (EXTRACT(EPOCH FROM (NOW() - r.created_at)) / (90 * 86400))) as recency_score
        FROM reranked r
        LEFT JOIN keyword_search k ON r.id = k.id
        WHERE r.semantic_sim > similarity_threshold
    )
    SELECT
        s.chunk_id,
        s.file_id,
        s.content,
        s.title,
        s.semantic_score,
        s.keyword_score,
        s.recency_score,
        (s.semantic_score * semantic_weight + 
         s.keyword_score * keyword_weight + 
         s.recency_score * recency_weight) as combined_score,
        ROW_NUMBER() OVER (ORDER BY 
            (s.semantic_score * semantic_weight + 
             s.keyword_score * keyword_weight + 
             s.recency_score * recency_weight) DESC
        )::INTEGER as rank
    FROM scored s
    ORDER BY combined_score DESC
    LIMIT final_k;
END;
$$ LANGUAGE plpgsql;
```

**Key Features**:

- Step 1: Fast ANN search on 1024-dim vectors (50 candidates)
- Step 2: Rerank with 3072-dim vectors (accurate scoring)
- Step 3: BM25 keyword matching
- Step 4: Weighted scoring (60% semantic, 30% keyword, 10% recency)
- Supports filters (file types, tags)

---

### 2.3 Update ContextAssemblyService to Use Hybrid Search

**Update**: `src/services/ContextAssemblyService.ts`

Replace `getChunkLevelKnowledgeContext` (lines 211-278):

```typescript
private static async getChunkLevelKnowledgeContext(
  query: string,
  projectId: string,
  limit: number,
  minRelevanceScore: number
): Promise<ContextSource[]> {
  try {
    // Generate dual-track query embeddings
    const embeddingResult = await EmbeddingService.generateEmbedding(query);
    
    // Use advanced hybrid search
    const { data, error } = await supabase
      .rpc('search_knowledge_hybrid_advanced', {
        query_text: query,
        query_embedding_full: embeddingResult.embedding,
        query_embedding_small: embeddingResult.embeddingSmall,
        project_id_param: projectId,
        semantic_weight: 0.6,
        keyword_weight: 0.3,
        recency_weight: 0.1,
        similarity_threshold: minRelevanceScore,
        ann_k: 50,
        final_k: limit
      });
    
    if (error) {
      console.error('Hybrid search error:', error);
      return [];
    }
    
    return data.map((result: any) => ({
      type: 'knowledge' as const,
      source_id: result.chunk_id,
      content: result.content,
      relevance_score: result.combined_score,
      metadata: {
        file_id: result.file_id,
        file_title: result.title,
        search_type: 'hybrid',
        semantic_score: result.semantic_score,
        keyword_score: result.keyword_score,
        recency_score: result.recency_score,
        rank: result.rank
      }
    }));
  } catch (error) {
    console.error('Chunk-level knowledge context error:', error);
    return [];
  }
}
```

---

## Phase 3: Content Deduplication System (Week 2)

### 3.1 Add Deduplication Columns to Database

**Create Migration**: `supabase/migrations/add_deduplication_support.sql`

```sql
-- Add deduplication tracking columns
ALTER TABLE knowledge_files
ADD COLUMN IF NOT EXISTS simhash BIGINT,
ADD COLUMN IF NOT EXISTS duplicate_of UUID REFERENCES knowledge_files(id),
ADD COLUMN IF NOT EXISTS version INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS version_parent UUID REFERENCES knowledge_files(id);

-- Create index for fast duplicate detection
CREATE INDEX IF NOT EXISTS idx_knowledge_files_simhash ON knowledge_files(simhash);
CREATE INDEX IF NOT EXISTS idx_knowledge_files_file_hash ON knowledge_files(file_hash);

-- Create deduplication history table
CREATE TABLE IF NOT EXISTS knowledge_file_dedup_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    original_file_id UUID REFERENCES knowledge_files(id) ON DELETE CASCADE,
    duplicate_file_id UUID REFERENCES knowledge_files(id) ON DELETE CASCADE,
    similarity_score FLOAT NOT NULL,
    dedup_method TEXT CHECK (dedup_method IN ('exact_hash', 'simhash', 'semantic')),
    action_taken TEXT CHECK (action_taken IN ('merged', 'marked_duplicate', 'version_created')),
    merged_content TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

### 3.2 Create Content Deduplication Service

**Create**: `src/services/ContentDeduplicationService.ts`

```typescript
import crypto from 'crypto';
import { supabase } from './supabase';
import { EmbeddingService } from './EmbeddingService';

export class ContentDeduplicationService {
  
  // Step 1: Check exact duplicates via SHA-256
  static async checkExactDuplicate(content: string, projectId: string): Promise<string | null> {
    const hash = crypto.createHash('sha256').update(content).digest('hex');
    
    const { data } = await supabase
      .from('knowledge_files')
      .select('id, title')
      .eq('project_id', projectId)
      .eq('file_hash', hash)
      .single();
    
    return data?.id || null;
  }
  
  // Step 2: Calculate SimHash for near-duplicate detection
  static calculateSimHash(content: string): bigint {
    // Simple SimHash implementation (64-bit)
    const words = content.toLowerCase().match(/\w+/g) || [];
    const v = new Array(64).fill(0);
    
    for (const word of words) {
      const hash = this.hashString(word);
      for (let i = 0; i < 64; i++) {
        const bit = (hash >> BigInt(i)) & 1n;
        v[i] += bit === 1n ? 1 : -1;
      }
    }
    
    let simhash = 0n;
    for (let i = 0; i < 64; i++) {
      if (v[i] > 0) simhash |= 1n << BigInt(i);
    }
    
    return simhash;
  }
  
  private static hashString(str: string): bigint {
    let hash = 0n;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5n) - hash) + BigInt(str.charCodeAt(i));
    }
    return hash;
  }
  
  // Step 3: Find near-duplicates using SimHash (Hamming distance)
  static async findNearDuplicates(
    simhash: bigint, 
    projectId: string, 
    threshold: number = 8
  ): Promise<Array<{ id: string; title: string; similarity: number }>> {
    const { data } = await supabase
      .from('knowledge_files')
      .select('id, title, simhash')
      .eq('project_id', projectId)
      .not('simhash', 'is', null);
    
    if (!data) return [];
    
    const nearDuplicates = [];
    for (const file of data) {
      const hammingDistance = this.hammingDistance(simhash, BigInt(file.simhash));
      if (hammingDistance <= threshold) {
        nearDuplicates.push({
          id: file.id,
          title: file.title,
          similarity: 1 - (hammingDistance / 64)
        });
      }
    }
    
    return nearDuplicates.sort((a, b) => b.similarity - a.similarity);
  }
  
  private static hammingDistance(hash1: bigint, hash2: bigint): number {
    let xor = hash1 ^ hash2;
    let count = 0;
    while (xor !== 0n) {
      count += Number(xor & 1n);
      xor >>= 1n;
    }
    return count;
  }
  
  // Step 4: Semantic duplicate detection using embeddings
  static async findSemanticDuplicates(
    embedding: number[],
    projectId: string,
    threshold: number = 0.95
  ): Promise<Array<{ id: string; title: string; similarity: number }>> {
    const { data } = await supabase
      .rpc('find_similar_files_semantic', {
        query_embedding: embedding,
        project_id_param: projectId,
        similarity_threshold: threshold,
        max_results: 10
      });
    
    return data || [];
  }
  
  // Step 5: Smart content merging
  static async mergeKnowledgeFiles(
    primaryFileId: string,
    duplicateFileId: string,
    mergeStrategy: 'append' | 'smart' = 'smart'
  ): Promise<void> {
    const { data: primaryFile } = await supabase
      .from('knowledge_files')
      .select('*')
      .eq('id', primaryFileId)
      .single();
    
    const { data: duplicateFile } = await supabase
      .from('knowledge_files')
      .select('*')
      .eq('id', duplicateFileId)
      .single();
    
    if (!primaryFile || !duplicateFile) throw new Error('Files not found');
    
    let mergedContent: string;
    
    if (mergeStrategy === 'smart') {
      // Use AI to intelligently merge
      mergedContent = await this.aiSmartMerge(primaryFile.content, duplicateFile.content);
    } else {
      // Simple append with separator
      mergedContent = `${primaryFile.content}\n\n---\n\n${duplicateFile.content}`;
    }
    
    // Update primary file
    await supabase
      .from('knowledge_files')
      .update({ 
        content: mergedContent,
        version: primaryFile.version + 1
      })
      .eq('id', primaryFileId);
    
    // Mark duplicate as merged
    await supabase
      .from('knowledge_files')
      .update({ duplicate_of: primaryFileId })
      .eq('id', duplicateFileId);
    
    // Log deduplication action
    await supabase
      .from('knowledge_file_dedup_history')
      .insert({
        original_file_id: primaryFileId,
        duplicate_file_id: duplicateFileId,
        similarity_score: 1.0,
        dedup_method: 'semantic',
        action_taken: 'merged',
        merged_content: mergedContent
      });
  }
  
  private static async aiSmartMerge(content1: string, content2: string): Promise<string> {
    // Use Gemini to intelligently merge duplicate content
    const prompt = `You are merging two similar knowledge documents. Combine them intelligently:
    
Document 1:
${content1}

Document 2:
${content2}

Create a single, cohesive document that:
1. Preserves all unique information from both
2. Removes redundant content
3. Maintains logical structure
4. Uses markdown formatting

Return only the merged document, no explanations.`;
    
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 4000 }
        })
      }
    );
    
    const data = await response.json();
    return data.candidates[0].content.parts[0].text;
  }
}
```

---

### 3.3 Create Semantic Duplicate Detection Function

**Add to Migration**: `supabase/migrations/add_deduplication_support.sql`

```sql
CREATE OR REPLACE FUNCTION find_similar_files_semantic(
    query_embedding VECTOR(3072),
    project_id_param UUID,
    similarity_threshold FLOAT DEFAULT 0.95,
    max_results INTEGER DEFAULT 10
)
RETURNS TABLE (
    id UUID,
    title TEXT,
    similarity FLOAT
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        kf.id,
        kf.title,
        1 - (kf.embedding <=> query_embedding) as similarity
    FROM knowledge_files kf
    WHERE kf.project_id = project_id_param
        AND 1 - (kf.embedding <=> query_embedding) > similarity_threshold
    ORDER BY kf.embedding <=> query_embedding
    LIMIT max_results;
END;
$$ LANGUAGE plpgsql;
```

---

### 3.4 Integrate Deduplication into Upload Flow

**Update**: `src/services/KnowledgeProcessingService.ts`

Add deduplication check before processing:

```typescript
static async processFile(
  data: ProcessFileData,
  chunkingOptions: ChunkingOptions = {}
): Promise<KnowledgeFile> {
  try {
    // Step 1: Check for exact duplicates
    const fileHash = crypto.createHash('sha256').update(data.content).digest('hex');
    const exactDuplicate = await ContentDeduplicationService.checkExactDuplicate(
      data.content,
      data.project_id
    );
    
    if (exactDuplicate) {
      throw new Error(`Exact duplicate of file ${exactDuplicate} detected`);
    }
    
    // Step 2: Calculate SimHash for near-duplicate detection
    const simhash = ContentDeduplicationService.calculateSimHash(data.content);
    const nearDuplicates = await ContentDeduplicationService.findNearDuplicates(
      simhash,
      data.project_id,
      8 // Hamming distance threshold
    );
    
    if (nearDuplicates.length > 0) {
      console.warn('Near-duplicate detected:', nearDuplicates[0]);
      // Optionally prompt user or auto-merge
    }
    
    // Step 3: Create knowledge file with dedup metadata
    const knowledgeFile = await this.createKnowledgeFile({
      ...data,
      file_hash: fileHash,
      metadata: {
        ...data.metadata,
        simhash: simhash.toString()
      }
    });
    
    // Continue with normal processing...
    // (rest of existing code)
  }
}
```

---

## Phase 4: Enhanced Semantic Chunking (Week 2)

### 4.1 Create Semantic Chunking Service

**Create**: `src/services/SemanticChunkingService.ts`

````typescript
import { GeminiClient } from './GeminiClient';

export interface SemanticChunk {
  content: string;
  title: string;
  reasoning: string;
  startIndex: number;
  endIndex: number;
}

export class SemanticChunkingService {
  
  // Hybrid approach: AI chunking for complex docs, deterministic for simple ones
  static async chunkContent(
    content: string,
    fileName: string,
    options: {
      maxChunkSize?: number;
      useAI?: boolean;
      preserveMarkdown?: boolean;
      preserveCode?: boolean;
    } = {}
  ): Promise<SemanticChunk[]> {
    const useAI = options.useAI ?? this.shouldUseAI(content);
    
    if (useAI) {
      return await this.aiSemanticChunking(content, fileName, options);
    } else {
      return await this.deterministicSemanticChunking(content, options);
    }
  }
  
  // Determine if content is complex enough to warrant AI chunking
  private static shouldUseAI(content: string): boolean {
    const hasComplexStructure = /#{1,6}\s/.test(content); // Markdown headers
    const hasCodeBlocks = /```/.test(content);
    const hasLists = /^[-*+]\s/m.test(content) || /^\d+\.\s/m.test(content);
    const wordCount = content.split(/\s+/).length;
    
    return (hasComplexStructure || hasCodeBlocks || hasLists) && wordCount > 500;
  }
  
  // AI-powered semantic chunking (for complex documents)
  private static async aiSemanticChunking(
    content: string,
    fileName: string,
    options: any
  ): Promise<SemanticChunk[]> {
    const maxChunkSize = options.maxChunkSize || 2000;
    
    const prompt = `Analyze this document and split it into semantic chunks.

Document: ${fileName}
Content:
${content}

Rules:
1. Each chunk should be ${maxChunkSize * 0.4}-${maxChunkSize} characters
2. Split at natural topic boundaries
3. Preserve complete thoughts and code blocks
4. Maintain markdown structure within chunks
5. Each chunk must be self-contained and meaningful

Return JSON array:
[{
  "content": "chunk text with preserved formatting",
  "title": "descriptive title (3-6 words)",
  "reasoning": "why this is a distinct chunk"
}]`;
    
    const response = await GeminiClient.generateJson(prompt, 4000);
    const chunks = JSON.parse(this.cleanJsonResponse(response));
    
    return chunks.map((chunk: any, index: number) => ({
      ...chunk,
      startIndex: index,
      endIndex: index
    }));
  }
  
  // Deterministic semantic chunking (for simple documents)
  private static async deterministicSemanticChunking(
    content: string,
    options: any
  ): Promise<SemanticChunk[]> {
    const maxChunkSize = options.maxChunkSize || 2000;
    const chunks: SemanticChunk[] = [];
    
    // Strategy 1: Split by markdown headers
    if (options.preserveMarkdown && /#{1,6}\s/.test(content)) {
      return this.splitByMarkdownHeaders(content, maxChunkSize);
    }
    
    // Strategy 2: Split by paragraphs
    const paragraphs = content.split(/\n\n+/);
    let currentChunk = '';
    let chunkIndex = 0;
    
    for (const para of paragraphs) {
      if ((currentChunk + para).length > maxChunkSize && currentChunk.length > 0) {
        chunks.push({
          content: currentChunk.trim(),
          title: this.extractTitle(currentChunk),
          reasoning: 'Paragraph boundary split',
          startIndex: chunkIndex,
          endIndex: chunkIndex
        });
        currentChunk = para;
        chunkIndex++;
      } else {
        currentChunk += (currentChunk ? '\n\n' : '') + para;
      }
    }
    
    if (currentChunk.trim()) {
      chunks.push({
        content: currentChunk.trim(),
        title: this.extractTitle(currentChunk),
        reasoning: 'Final chunk',
        startIndex: chunkIndex,
        endIndex: chunkIndex
      });
    }
    
    return chunks;
  }
  
  // Split by markdown headers (preserves structure)
  private static splitByMarkdownHeaders(content: string, maxSize: number): SemanticChunk[] {
    const chunks: SemanticChunk[] = [];
    const sections = content.split(/(?=^#{1,6}\s)/m);
    
    let currentChunk = '';
    let chunkIndex = 0;
    
    for (const section of sections) {
      if ((currentChunk + section).length > maxSize && currentChunk.length > 0) {
        chunks.push({
          content: currentChunk.trim(),
          title: this.extractMarkdownTitle(currentChunk),
          reasoning: 'Markdown section boundary',
          startIndex: chunkIndex,
          endIndex: chunkIndex
        });
        currentChunk = section;
        chunkIndex++;
      } else {
        currentChunk += (currentChunk ? '\n\n' : '') + section;
      }
    }
    
    if (currentChunk.trim()) {
      chunks.push({
        content: currentChunk.trim(),
        title: this.extractMarkdownTitle(currentChunk),
        reasoning: 'Final section',
        startIndex: chunkIndex,
        endIndex: chunkIndex
      });
    }
    
    return chunks;
  }
  
  private static extractMarkdownTitle(content: string): string {
    const match = content.match(/^#{1,6}\s+(.+)$/m);
    return match ? match[1].trim() : this.extractTitle(content);
  }
  
  private static extractTitle(content: string): string {
    const firstLine = content.split('\n')[0].trim();
    return firstLine.substring(0, 50);
  }
  
  private static cleanJsonResponse(response: string): string {
    return response.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
  }
}
````

---

### 4.2 Update Edge Function to Use Semantic Chunking

**Update**: `supabase/functions/process-file/index.ts`

Replace the `createChunksWithAI` function (line 38) with:

````typescript
async function createChunksWithAI(content: string, fileName: string, supabase: any, geminiApiKey: string): Promise<Chunk[]> {
  // Use hybrid approach: AI for complex, deterministic for simple
  const shouldUseAI = content.length > 2000 && (/#{1,6}\s/.test(content) || /```/.test(content));
  
  if (shouldUseAI) {
    // Existing AI chunking logic (keep as is)
    // ...
  } else {
    // Use deterministic semantic chunking
    return createDeterministicChunks(content, fileName);
  }
}

function createDeterministicChunks(content: string, fileName: string): Chunk[] {
  const maxChunkSize = 2000;
  const chunks: Chunk[] = [];
  
  // Split by markdown headers if present
  if (/^#{1,6}\s/m.test(content)) {
    const sections = content.split(/(?=^#{1,6}\s)/m);
    
    for (const section of sections) {
      if (section.length <= maxChunkSize) {
        chunks.push({
          content: section.trim(),
          metadata: { section: extractTitle(section), chunkType: 'markdown_section' }
        });
      } else {
        // Section too large, split by paragraphs
        const subChunks = splitByParagraphs(section, maxChunkSize);
        chunks.push(...subChunks);
      }
    }
  } else {
    // No markdown structure, split by paragraphs
    chunks.push(...splitByParagraphs(content, maxChunkSize));
  }
  
  return chunks;
}

function splitByParagraphs(content: string, maxSize: number): Chunk[] {
  const paragraphs = content.split(/\n\n+/);
  const chunks: Chunk[] = [];
  let currentChunk = '';
  
  for (const para of paragraphs) {
    if ((currentChunk + para).length > maxSize && currentChunk.length > 0) {
      chunks.push({
        content: currentChunk.trim(),
        metadata: { chunkType: 'paragraph_boundary' }
      });
      currentChunk = para;
    } else {
      currentChunk += (currentChunk ? '\n\n' : '') + para;
    }
  }
  
  if (currentChunk.trim()) {
    chunks.push({
      content: currentChunk.trim(),
      metadata: { chunkType: 'final_chunk' }
    });
  }
  
  return chunks;
}

function extractTitle(content: string): string {
  const match = content.match(/^#{1,6}\s+(.+)$/m);
  return match ? match[1].trim() : content.split('\n')[0].substring(0, 50);
}
````

---

## Phase 5: Performance Optimization (Week 3)

### 5.1 Add Result Caching Layer

**Create**: `src/services/SearchCacheService.ts`

```typescript
export class SearchCacheService {
  private static cache = new Map<string, { result: any; timestamp: number }>();
  private static readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes
  private static readonly MAX_CACHE_SIZE = 100;
  
  static getCacheKey(query: string, projectId: string, options: any): string {
    return crypto.createHash('md5')
      .update(JSON.stringify({ query, projectId, options }))
      .digest('hex');
  }
  
  static get(key: string): any | null {
    const cached = this.cache.get(key);
    if (!cached) return null;
    
    // Check if expired
    if (Date.now() - cached.timestamp > this.CACHE_TTL) {
      this.cache.delete(key);
      return null;
    }
    
    return cached.result;
  }
  
  static set(key: string, result: any): void {
    // Implement LRU eviction
    if (this.cache.size >= this.MAX_CACHE_SIZE) {
      const oldestKey = this.cache.keys().next().value;
      this.cache.delete(oldestKey);
    }
    
    this.cache.set(key, {
      result,
      timestamp: Date.now()
    });
  }
  
  static invalidate(projectId: string): void {
    // Invalidate all caches for a project when new content is added
    const keysToDelete: string[] = [];
    for (const [key, value] of this.cache.entries()) {
      if (key.includes(projectId)) {
        keysToDelete.push(key);
      }
    }
    keysToDelete.forEach(key => this.cache.delete(key));
  }
}
```

---

### 5.2 Integrate Caching into ContextAssemblyService

**Update**: `src/services/ContextAssemblyService.ts`

Add caching to `getChunkLevelKnowledgeContext`:

```typescript
private static async getChunkLevelKnowledgeContext(
  query: string,
  projectId: string,
  limit: number,
  minRelevanceScore: number
): Promise<ContextSource[]> {
  // Check cache first
  const cacheKey = SearchCacheService.getCacheKey(query, projectId, { limit, minRelevanceScore });
  const cached = SearchCacheService.get(cacheKey);
  if (cached) {
    console.log('Cache hit for query:', query);
    return cached;
  }
  
  try {
    // ... existing hybrid search code ...
    
    const results = data.map((result: any) => ({ /* ... */ }));
    
    // Cache results
    SearchCacheService.set(cacheKey, results);
    
    return results;
  } catch (error) {
    console.error('Chunk-level knowledge context error:', error);
    return [];
  }
}
```

---

### 5.3 Optimize Database Indexes

**Create Migration**: `supabase/migrations/optimize_indexes.sql`

```sql
-- Optimize vector search with HNSW indexes (faster than IVFFlat for < 1M vectors)
CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_embedding_hnsw 
ON knowledge_chunks 
USING hnsw (embedding vector_cosine_ops)
WITH (m = 16, ef_construction = 64);

CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_embedding_small_hnsw 
ON knowledge_chunks 
USING hnsw (embedding_small vector_cosine_ops)
WITH (m = 16, ef_construction = 64);

CREATE INDEX IF NOT EXISTS idx_knowledge_files_embedding_hnsw 
ON knowledge_files 
USING hnsw (embedding vector_cosine_ops)
WITH (m = 16, ef_construction = 64);

CREATE INDEX IF NOT EXISTS idx_knowledge_files_embedding_small_hnsw 
ON knowledge_files 
USING hnsw (embedding_small vector_cosine_ops)
WITH (m = 16, ef_construction = 64);

-- Composite indexes for common filter queries
CREATE INDEX IF NOT EXISTS idx_knowledge_files_project_status 
ON knowledge_files(project_id, processing_status) 
WHERE processing_status = 'completed';

CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_file_index 
ON knowledge_chunks(knowledge_file_id, chunk_index);

-- Partial index for active files only
CREATE INDEX IF NOT EXISTS idx_knowledge_files_active 
ON knowledge_files(project_id, created_at DESC) 
WHERE duplicate_of IS NULL;
```

**Notes**:

- HNSW is faster than IVFFlat for datasets < 1M vectors
- `m=16` controls recall/speed tradeoff (higher = better recall, slower build)
- `ef_construction=64` controls index build quality
- Partial indexes reduce index size for common queries

---

### 5.4 Add Query Performance Monitoring

**Create**: `src/services/PerformanceMonitoringService.ts`

```typescript
export class PerformanceMonitoringService {
  private static metrics = new Map<string, {
    count: number;
    totalTime: number;
    avgTime: number;
    maxTime: number;
    minTime: number;
  }>();
  
  static startTimer(operation: string): () => void {
    const start = performance.now();
    
    return () => {
      const duration = performance.now() - start;
      this.recordMetric(operation, duration);
      
      if (duration > 1000) {
        console.warn(`Slow operation: ${operation} took ${duration.toFixed(2)}ms`);
      }
    };
  }
  
  private static recordMetric(operation: string, duration: number): void {
    const existing = this.metrics.get(operation);
    
    if (existing) {
      existing.count++;
      existing.totalTime += duration;
      existing.avgTime = existing.totalTime / existing.count;
      existing.maxTime = Math.max(existing.maxTime, duration);
      existing.minTime = Math.min(existing.minTime, duration);
    } else {
      this.metrics.set(operation, {
        count: 1,
        totalTime: duration,
        avgTime: duration,
        maxTime: duration,
        minTime: duration
      });
    }
  }
  
  static getMetrics(): any {
    return Object.fromEntries(this.metrics);
  }
  
  static logMetrics(): void {
    console.table(this.getMetrics());
  }
}
```

---

### 5.5 Add Batch Embedding Generation

**Update**: `src/services/EmbeddingService.ts`

Optimize batch processing:

```typescript
static async generateEmbeddings(
  texts: string[],
  options: EmbeddingOptions = {}
): Promise<EmbeddingResult[]> {
  const batchSize = 10; // Gemini can handle ~10 concurrent requests
  const results: EmbeddingResult[] = [];
  
  // Process in parallel batches
  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    
    // Parallel execution within batch
    const batchPromises = batch.map(text => 
      this.generateEmbedding(text, options)
        .catch(err => {
          console.error('Batch embedding error:', err);
          return null;
        })
    );
    
    const batchResults = await Promise.all(batchPromises);
    results.push(...batchResults.filter(r => r !== null) as EmbeddingResult[]);
  }
  
  return results;
}
```

---

## Phase 6: Testing & Validation (Week 3)

### 6.1 Create RAG Test Suite

**Create**: `src/tests/rag.test.ts`

```typescript
describe('RAG Enhancement Tests', () => {
  
  describe('Embedding Consistency', () => {
    it('should generate dual-track embeddings', async () => {
      const result = await EmbeddingService.generateEmbedding('test content');
      expect(result.embedding).toHaveLength(3072);
      expect(result.embeddingSmall).toHaveLength(1024);
    });
    
    it('should derive small embedding from full', () => {
      const full = Array.from({ length: 3072 }, () => Math.random());
      const small = full.slice(0, 1024);
      expect(small).toHaveLength(1024);
    });
  });
  
  describe('Hybrid Search', () => {
    it('should combine semantic and keyword scores', async () => {
      const results = await ContextAssemblyService.getKnowledgeContext(
        'machine learning algorithms',
        projectId,
        5,
        0.3,
        'other'
      );
      
      expect(results[0].metadata.semantic_score).toBeDefined();
      expect(results[0].metadata.keyword_score).toBeDefined();
      expect(results[0].relevance_score).toBeGreaterThan(0);
    });
  });
  
  describe('Content Deduplication', () => {
    it('should detect exact duplicates', async () => {
      const content = 'test content for deduplication';
      const duplicate = await ContentDeduplicationService.checkExactDuplicate(content, projectId);
      expect(duplicate).toBeNull(); // First upload
      
      // Upload twice
      await uploadFile(content);
      const duplicate2 = await ContentDeduplicationService.checkExactDuplicate(content, projectId);
      expect(duplicate2).toBeDefined();
    });
    
    it('should calculate SimHash correctly', () => {
      const content1 = 'The quick brown fox jumps over the lazy dog';
      const content2 = 'The quick brown fox jumped over the lazy dog'; // 1 word diff
      
      const hash1 = ContentDeduplicationService.calculateSimHash(content1);
      const hash2 = ContentDeduplicationService.calculateSimHash(content2);
      
      expect(hash1).not.toBe(hash2);
      // Hamming distance should be small
    });
  });
  
  describe('Semantic Chunking', () => {
    it('should preserve markdown structure', async () => {
      const markdown = `# Title\n\n## Section 1\nContent 1\n\n## Section 2\nContent 2`;
      const chunks = await SemanticChunkingService.chunkContent(markdown, 'test.md', {
        preserveMarkdown: true
      });
      
      expect(chunks.length).toBeGreaterThan(1);
      expect(chunks[0].content).toContain('#');
    });
  });
});
```

---

### 6.2 Performance Benchmarks

**Create**: `src/tests/performance.test.ts`

```typescript
describe('Performance Benchmarks', () => {
  
  it('should complete hybrid search in < 200ms', async () => {
    const start = performance.now();
    
    await ContextAssemblyService.getKnowledgeContext(
      'test query',
      projectId,
      10,
      0.3,
      'other'
    );
    
    const duration = performance.now() - start;
    expect(duration).toBeLessThan(200);
  });
  
  it('should batch embed 100 chunks in < 30s', async () => {
    const texts = Array.from({ length: 100 }, (_, i) => `Test content ${i}`);
    
    const start = performance.now();
    await EmbeddingService.generateEmbeddings(texts);
    const duration = performance.now() - start;
    
    expect(duration).toBeLessThan(30000); // 30 seconds
  });
});
```

---

## Implementation Checklist

### Phase 1: Embeddings (Week 1)

- [ ] Update `EmbeddingService.generateEmbedding()` to return dual-track embeddings
- [ ] Update `EmbeddingResult` interface to include `embeddingSmall`
- [ ] Update `KnowledgeProcessingService` to store both embeddings
- [ ] Update `SynapseBootstrapService` to use dual-track
- [ ] Update Edge Function to generate dual-track embeddings
- [ ] Migrate existing files to dual-track (run backfill script)

### Phase 2: Hybrid Search (Week 1-2)

- [ ] Create migration for BM25 support (tsvector columns + GIN indexes)
- [ ] Create `search_knowledge_hybrid_advanced` function
- [ ] Update `ContextAssemblyService.getChunkLevelKnowledgeContext()` to use hybrid search
- [ ] Test hybrid search with semantic + keyword queries
- [ ] Validate weighted scoring (60% semantic, 30% keyword, 10% recency)

### Phase 3: Deduplication (Week 2)

- [ ] Create migration for deduplication columns (simhash, duplicate_of, version)
- [ ] Create `ContentDeduplicationService` with SHA-256, SimHash, semantic detection
- [ ] Create `find_similar_files_semantic` database function
- [ ] Integrate dedup checks into `KnowledgeProcessingService.processFile()`
- [ ] Test exact, near-duplicate, and semantic duplicate detection
- [ ] Implement AI-powered smart merging

### Phase 4: Semantic Chunking (Week 2)

- [ ] Create `SemanticChunkingService` with

### To-dos

- [ ] Bootstrap Tauri + React + Vite + TS workspace
- [ ] Initialize Supabase project, enable pgvector, set RLS and auth
- [ ] Create schema and indexes for chunks, embeddings, messages
- [ ] Wire Supabase Realtime channels and presence
- [ ] Implement tldraw canvas with Yjs sync and persistence
- [ ] Implement chat UI with SSE and Gemini proxy function
- [ ] Implement ingestion, chunking, and batch embeddings with Gemini
- [ ] Implement hybrid search (pgvector + FTS) and rerank
- [ ] Add Synapse AI monitor and suggestion actions
- [ ] Implement agent roles and orchestration logic
- [ ] Add caching, eval harness, telemetry, packaging