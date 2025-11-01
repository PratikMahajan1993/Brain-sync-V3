# Brain Sync - Knowledge Chunking and Embedding Documentation

## Overview

The knowledge chunking and embedding system is responsible for processing knowledge files, splitting them into semantically meaningful chunks, and generating vector embeddings for efficient retrieval. This system enables the RAG (Retrieval-Augmented Generation) functionality by creating searchable vector representations of knowledge content.

## Processing Pipeline

### High-Level Flow

```
File Upload
    ↓
Deduplication Check
    ↓
Knowledge File Creation
    ↓
Content Chunking
    ↓
Embedding Generation
    ↓
Storage & Indexing
    ↓
Status: Completed
```

## Deduplication

### Purpose

Prevents duplicate content from being processed multiple times, saving storage and processing resources.

### Implementation

**Service**: `ContentDeduplicationService`

#### Exact Duplicate Detection

**Method**: `checkExactDuplicate(content, projectId)`

**Process**:
1. Calculate SHA-256 hash of file content
2. Query `knowledge_files` table for matching `file_hash`
3. Return duplicate file ID if found
4. Block processing if exact duplicate exists

**Hash Storage**: Stored in `knowledge_files.file_hash` column

#### Near-Duplicate Detection

**Method**: `calculateSimHash(content)` and `findNearDuplicates(simhash, projectId, threshold)`

**Process**:
1. Calculate SimHash (similarity hash) of file content
2. Store SimHash in `knowledge_files.simhash` column
3. Query for files with similar SimHash (Hamming distance ≤ threshold)
4. Return near-duplicates for user review

**SimHash Benefits**:
- Detects similar content even with minor variations
- Handles reordering of content sections
- Tolerates small text differences

**Threshold**: Default Hamming distance threshold is 8 bits

**Storage**: Stored as `BIGINT` in `knowledge_files.simhash`

## Chunking Strategies

### Semantic Chunking Service

**Location**: `src/services/SemanticChunkingService.ts`

Handles intelligent chunking with AI assistance for complex documents.

#### Hybrid Approach

The system uses a hybrid approach:
- **AI Chunking**: For complex documents with structure
- **Deterministic Chunking**: For simple documents

#### Decision Logic

**Method**: `shouldUseAI(content)`

**Criteria for AI Chunking**:
- Contains markdown headers (`#` syntax)
- Contains code blocks (```)
- Contains lists (bullet or numbered)
- Word count > 500 words

If all criteria are met, AI chunking is used; otherwise, deterministic chunking.

#### AI Semantic Chunking

**Method**: `aiSemanticChunking(content, fileName, options)`

**Process**:
1. Analyzes document structure using Gemini 2.5 Flash
2. Splits at natural topic boundaries
3. Preserves markdown structure and code blocks
4. Ensures chunks are self-contained and meaningful

**Chunk Size**: Configurable (default: 2000 characters, range: 40%-100% of max size)

**Output Format**:
```json
[{
  "content": "chunk text with preserved formatting",
  "title": "descriptive title (3-6 words)",
  "reasoning": "why this is a distinct chunk"
}]
```

**Fallback**: Falls back to deterministic chunking if AI chunking fails

#### Deterministic Chunking

**Method**: `deterministicSemanticChunking(content, options)`

**Strategies**:

1. **Markdown Header Split** (if `preserveMarkdown: true`)
   - Splits at markdown header boundaries (`#`, `##`, etc.)
   - Preserves section structure
   - Method: `splitByMarkdownHeaders()`

2. **Paragraph Split** (default)
   - Splits at paragraph boundaries (`\n\n+`)
   - Accumulates paragraphs until chunk size limit
   - Extracts title from first line

**Default Chunk Size**: 1000 characters
**Default Overlap**: 200 characters
**Minimum Chunk Size**: 100 characters
**Maximum Chunk Size**: 2000 characters

### Edge Function Chunking

**Location**: `supabase/functions/process-file/index.ts`

#### AI-Assisted Chunking

**Function**: `createChunksWithAI(content, fileName, supabase, apiKey)`

**Process**:
1. Determines if document is complex
   - Checks for markdown headers
   - Checks for code blocks
   - Checks for lists
   - Counts words

2. Uses deterministic chunking (simpler and more reliable)
   - Method: `createDeterministicChunks(content)`
   - Min chunk size: 150 characters
   - Max chunk size: 600 characters
   - Max total chars per chunk: 10000

3. If no chunks created (content too short), creates single chunk with all content

**Chunk Metadata**:
```json
{
  "title": "File title or section",
  "section": "Section name",
  "chunkType": "full|section|paragraph",
  "wordCount": 123,
  "qualityScore": 0.8
}
```

## Embedding Generation

### Embedding Model

**Model**: `gemini-embedding-001`
**Provider**: Google Gemini API
**Dimensions**: 3072 (full), 1024 (small)
**Task Type**: `RETRIEVAL_DOCUMENT` for knowledge chunks
**Task Type**: `RETRIEVAL_QUERY` for user queries

### Embedding Service

**Location**: `src/services/EmbeddingService.ts`

#### Key Methods

**`generateEmbedding(text, options)`**

**Process**:
1. Validates text length (max 8000 tokens ≈ 32,000 characters)
2. Retrieves Gemini API key
3. Calls Gemini Embedding API:
   ```json
   {
     "model": "models/gemini-embedding-001",
     "content": {
       "parts": [{"text": text.trim()}]
     },
     "taskType": "RETRIEVAL_DOCUMENT",
     "outputDimensionality": 3072
   }
   ```
4. Extracts embedding vector from response
5. Derives small embedding (first 1024 dimensions)
6. Returns both full and small embeddings

**Returns**:
```typescript
{
  embedding: number[],      // 3072 dimensions
  embeddingSmall: number[], // 1024 dimensions
  dimensions: number,
  model: string,
  tokenCount: number
}
```

**`generateEmbeddings(texts, options)`**

Batch processing for multiple texts:
- Processes in batches of 10
- Parallel execution within batch
- Error handling per item (non-fatal)

**`generateChunkEmbedding(content, metadata, options)`**

Generates embedding for knowledge chunk:
1. Preprocesses content with metadata
2. Adds metadata context (title, file_type, tags)
3. Calls `generateEmbedding()` with processed content

**Preprocessing**:
```typescript
processed = `Title: ${metadata.title}\n\n${content}`;
if (metadata.file_type) {
  processed = `Type: ${metadata.file_type}\n\n${processed}`;
}
if (metadata.tags) {
  processed = `Tags: ${metadata.tags.join(', ')}\n\n${processed}`;
}
```

### Dual-Track Embedding System

#### Full Embeddings (3072 dimensions)

**Purpose**: High-precision similarity calculation
**Storage**: `knowledge_chunks.embedding` (VECTOR(3072))
**Use Cases**:
- Reranking candidates in advanced search
- Final similarity scoring
- File-level semantic search

#### Small Embeddings (1024 dimensions)

**Purpose**: Fast approximate search
**Storage**: `knowledge_chunks.embedding_small` (VECTOR(1024))
**Use Cases**:
- ANN (Approximate Nearest Neighbor) search
- Fast candidate retrieval
- Stays within pgvector's 2000-dimension limit for indexes

#### Generation Strategy

1. Always generate full 3072-dim embedding
2. Automatically derive 1024-dim by slicing first 1024 dimensions
3. Store both embeddings for optimal performance

### Embedding Generation Flow

#### File-Level Embeddings

**Location**: Edge Function `process-file`

**Process**:
1. Generate embedding for full file content
2. Store in `knowledge_files.embedding` (VECTOR(3072))
3. Also store `embedding_small` (VECTOR(1024))
4. Update `embedding_model` and `embedding_dimensions`

**Content Used**: Full file content (can be very long)

#### Chunk-Level Embeddings

**Location**: Edge Function `process-file`

**Process**:
1. For each chunk created:
   - Generate embedding for chunk content
   - Store in `knowledge_chunks.embedding` (VECTOR(3072))
   - Store small embedding in `knowledge_chunks.embedding_small` (VECTOR(1024))
2. Update chunk record with embeddings

**Content Used**: Individual chunk content (typically 150-600 characters)

### Error Handling

**Validation**:
- Check embedding length matches expected dimensions (3072)
- Log warnings if dimensions don't match
- Continue processing even if some embeddings fail

**Fallback**:
- File/chunk created without embeddings
- Embeddings can be regenerated later
- Processing status tracks embedding completion

## Knowledge Processing Service

**Location**: `src/services/KnowledgeProcessingService.ts`

Orchestrates the entire knowledge file processing pipeline.

### Main Method

**`processFile(data: ProcessFileData, chunkingOptions: ChunkingOptions)`**

**Process Steps**:

1. **Deduplication Check**
   - Check exact duplicates (file_hash)
   - Calculate SimHash for near-duplicate detection
   - Warn if near-duplicates found

2. **Create Knowledge File**
   - Insert record in `knowledge_files` table
   - Set status to `pending`
   - Initialize metadata

3. **Update Status to Processing**
   - Set `processing_status = 'processing'`

4. **Generate Summary**
   - Use AI to generate file summary
   - Store in `knowledge_files.summary`

5. **Create Chunks**
   - Call `createChunks()` method
   - Apply chunking strategy (AI or deterministic)
   - Store chunks in `knowledge_chunks` table

6. **Generate Chunk Embeddings**
   - For each chunk:
     - Generate embedding using `EmbeddingService`
     - Store full and small embeddings
     - Update chunk record

7. **Update File Status**
   - Set `processing_status = 'completed'`
   - Update `chunk_count`
   - Save summary

8. **Error Handling**
   - On error: Set status to `failed`
   - Log error details
   - Re-throw for UI handling

### Chunk Creation Method

**`createChunks(knowledgeFileId, content, metadata, chunkingOptions)`**

**Process**:
1. Determine chunking strategy
2. Call `SemanticChunkingService.chunkContent()`
3. For each chunk:
   - Insert into `knowledge_chunks` table
   - Store chunk_index, content, metadata
   - Set embedding fields to null (generated later)

**Chunk Metadata**:
```json
{
  "title": "Chunk title",
  "section": "Section name",
  "chunkType": "full|section|paragraph",
  "wordCount": 123,
  "qualityScore": 0.8,
  "processedBy": "knowledge-processing-service",
  "processingTimestamp": "ISO timestamp"
}
```

### Summary Generation

**Method**: `generateSummary(content)`

**Process**:
1. Uses AI (Gemini) to generate concise summary
2. Focuses on key points and structure
3. Typically 100-200 characters
4. Stored in `knowledge_files.summary`

## Edge Functions

### process-file

**Location**: `supabase/functions/process-file/index.ts`

Serverless function for processing knowledge files.

**Responsibilities**:
1. Receives file upload request
2. Creates knowledge file record
3. Creates chunks using AI-assisted chunking
4. Generates embeddings for file and chunks
5. Updates processing status

**Request Format**:
```typescript
{
  projectId: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  fileContent: string;
  fileHash: string;
  summary?: string;
  tags?: string[];
  originalFileName?: string;
  originalFileType?: string;
}
```

**Response Format**:
```typescript
{
  success: boolean;
  knowledgeFileId?: string;
  error?: string;
}
```

**Processing Flow**:
1. Validate required fields
2. Create Supabase client
3. Retrieve Gemini API key
4. Create knowledge file
5. Create chunks with AI
6. Generate file-level embedding
7. Generate chunk-level embeddings
8. Update chunk count
9. Return success response

### generate-chunks-stream

**Location**: `supabase/functions/generate-chunks-stream/index.ts`

Streaming chunk generation for large files.

**Purpose**: Handle large files without timeout issues

**Process**:
- Streams chunk creation
- Generates embeddings incrementally
- Provides progress updates

### regenerate-chunks

**Location**: `supabase/functions/regenerate-chunks/index.ts`

Regenerates chunks for existing knowledge files.

**Use Cases**:
- Chunking strategy changed
- Need to reprocess with new parameters
- Fixing corrupted chunks

**Process**:
1. Deletes existing chunks for file
2. Analyzes document complexity
3. Creates new chunks
4. Generates embeddings
5. Updates file status

## Database Schema

### knowledge_files

**Embedding Columns**:
- `embedding`: VECTOR(3072) - Full file embedding
- `embedding_small`: VECTOR(1024) - Small embedding (may not exist)
- `embedding_model`: TEXT - Model used (default: "gemini-embedding-001")
- `embedding_dimensions`: INTEGER - Embedding dimensions (default: 3072)

**Deduplication Columns**:
- `file_hash`: TEXT UNIQUE - SHA-256 hash for exact duplicates
- `simhash`: BIGINT - SimHash for near-duplicate detection

**Processing Columns**:
- `processing_status`: TEXT - Status: `pending`, `processing`, `completed`, `failed`
- `chunk_count`: INTEGER - Number of chunks created
- `summary`: TEXT - AI-generated file summary

### knowledge_chunks

**Embedding Columns**:
- `embedding`: VECTOR(3072) - Full chunk embedding
- `embedding_small`: VECTOR(1024) - Small embedding for ANN search

**Chunk Metadata**:
- `chunk_index`: INTEGER - Order within file
- `content`: TEXT - Chunk content
- `metadata`: JSONB - Chunk metadata (title, section, type, etc.)

**Indexes**:
- Vector index on `embedding` (IVFFlat, 100 lists)
- Index on `knowledge_file_id`
- Index on `created_at DESC`

## Performance Optimization

### Batch Processing

**Embedding Generation**:
- Processes embeddings in batches of 10
- Parallel execution within batch
- Non-fatal error handling per item

**Chunk Insertion**:
- Batch inserts where possible
- Individual inserts for metadata tracking

### Caching

**No Direct Caching**: Embeddings are not cached (always generated fresh)

**Rationale**:
- Content may change
- Embedding generation is relatively fast
- Database stores embeddings persistently

### Vector Indexing

**Index Type**: IVFFlat
**Configuration**:
- Lists: 100
- Operator Class: `vector_cosine_ops`
- Dimensions: 3072

**Performance**:
- Fast approximate search
- Good balance of speed and accuracy
- Suitable for most use cases

### Processing Limits

**Text Length**:
- Max tokens per embedding: 8000
- Max characters: ~32,000 (rough estimate: 4 chars/token)

**Chunk Size**:
- Min: 100 characters
- Default: 1000 characters
- Max: 2000 characters
- Edge function default: 150-600 characters

**File Size**:
- No hard limit (handled by chunking)
- Large files split into multiple chunks
- Streaming available for very large files

## Error Handling

### Deduplication Errors

- **Exact Duplicate**: Throws error, prevents processing
- **Near Duplicate**: Logs warning, continues processing (user can review)

### Chunking Errors

- **AI Chunking Failure**: Falls back to deterministic chunking
- **No Chunks Created**: Creates single chunk with all content
- **Invalid Content**: Logs error, sets status to `failed`

### Embedding Errors

- **API Failure**: Logs error, continues without embeddings
- **Invalid Dimensions**: Logs warning, continues processing
- **Timeout**: Logs error, can retry later

### Status Tracking

- **pending**: Initial state
- **processing**: Currently being processed
- **completed**: Successfully processed with embeddings
- **failed**: Processing failed (can retry)

## Best Practices

### Content Preparation

1. **Structure**: Use markdown headers for better chunking
2. **Size**: Aim for 500-2000 characters per natural section
3. **Formatting**: Preserve structure (code blocks, lists)
4. **Metadata**: Include descriptive titles and tags

### Chunking Strategy Selection

1. **Complex Documents**: Let AI chunking handle structured content
2. **Simple Documents**: Use deterministic chunking for speed
3. **Code Documentation**: Preserve code blocks intact
4. **Long Documents**: Ensure chunk overlap for context continuity

### Embedding Quality

1. **Metadata**: Include relevant metadata in embedding preprocessing
2. **Title**: Add title context for better semantic understanding
3. **Tags**: Include tags in preprocessing for categorization
4. **File Type**: Specify file type for specialized handling

### Performance

1. **Batch Size**: Use appropriate batch sizes (10 for embeddings)
2. **Error Handling**: Continue processing even if some items fail
3. **Status Monitoring**: Track processing status for user feedback
4. **Retry Logic**: Implement retry for transient failures

## Troubleshooting

### Chunking Issues

**Problem**: Chunks too large or too small
**Solution**: Adjust `chunkSize` and `chunkOverlap` parameters

**Problem**: Chunks split mid-sentence
**Solution**: Use AI chunking for better semantic boundaries

**Problem**: No chunks created
**Solution**: Content may be too short; system creates single chunk

### Embedding Issues

**Problem**: Embeddings not generating
**Solution**: Check Gemini API key, verify API quota

**Problem**: Wrong dimensions
**Solution**: Verify `outputDimensionality: 3072` in API call

**Problem**: Slow embedding generation
**Solution**: Use batch processing, check API rate limits

### Processing Issues

**Problem**: Files stuck in "processing" status
**Solution**: Check edge function logs, verify database connectivity

**Problem**: Duplicate detection not working
**Solution**: Verify `file_hash` calculation, check database constraints

**Problem**: Near-duplicates not detected
**Solution**: Adjust SimHash threshold (default: 8 bits)

## Future Enhancements

### Planned Improvements

1. **Adaptive Chunking**: Dynamically adjust chunk size based on content
2. **Semantic Chunking Enhancement**: Better AI chunking for code-heavy documents
3. **Embedding Caching**: Cache embeddings for unchanged content
4. **Incremental Processing**: Update only changed sections
5. **Quality Scoring**: Automated chunk quality assessment
6. **Multi-Language Support**: Optimized chunking for different languages

### Research Areas

1. **Chunk Overlap Optimization**: Dynamic overlap based on content type
2. **Hierarchical Chunking**: Multi-level chunking for large documents
3. **Embedding Compression**: Reduce storage without losing quality
4. **Alternative Embedding Models**: Support for other embedding providers







