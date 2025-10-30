import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface GenerateChunksStreamRequest {
  knowledgeFileId: string;
  forceRegenerate?: boolean;
}

interface ChunkData {
  index: number;
  content: string;
  metadata: {
    title?: string;
    section?: string;
    chunkType: 'header' | 'paragraph' | 'list' | 'code' | 'mixed';
    wordCount: number;
    qualityScore: number;
  };
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { knowledgeFileId, forceRegenerate = false }: GenerateChunksStreamRequest = await req.json()

    if (!knowledgeFileId) {
      return new Response(
        JSON.stringify({ error: 'knowledgeFileId is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Initialize Gemini
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY')
    if (!geminiApiKey) {
      throw new Error('GEMINI_API_KEY environment variable is required')
    }

    // Get the knowledge file
    const { data: file, error: fileError } = await supabase
      .from('knowledge_files')
      .select('*')
      .eq('id', knowledgeFileId)
      .single()

    if (fileError || !file) {
      throw new Error(`Failed to fetch knowledge file: ${fileError?.message || 'File not found'}`)
    }

    // Check if chunks already exist
    if (!forceRegenerate) {
      const { data: existingChunks, error: chunksError } = await supabase
        .from('knowledge_chunks')
        .select('id')
        .eq('knowledge_file_id', knowledgeFileId)

      if (chunksError) {
        throw new Error(`Failed to check existing chunks: ${chunksError.message}`)
      }

      if (existingChunks && existingChunks.length > 0) {
        return new Response(
          JSON.stringify({
            error: 'Chunks already exist. Use forceRegenerate=true to regenerate.',
            existingChunkCount: existingChunks.length
          }),
          { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
    }

    // Delete existing chunks if regenerating
    if (forceRegenerate) {
      const { error: deleteError } = await supabase
        .from('knowledge_chunks')
        .delete()
        .eq('knowledge_file_id', knowledgeFileId)

      if (deleteError) {
        throw new Error(`Failed to delete existing chunks: ${deleteError.message}`)
      }
    }

    // Update file status to processing
    await supabase
      .from('knowledge_files')
      .update({
        processing_status: 'processing',
        chunk_count: 0
      })
      .eq('id', knowledgeFileId)

    // Create Server-Sent Events stream
    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder()

        // Send progress event
        const sendEvent = (event: string, data: any) => {
          const eventData = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
          controller.enqueue(encoder.encode(eventData))
        }

        try {
          sendEvent('progress', { status: 'analyzing', progress: 10 })

          sendEvent('progress', { status: 'chunking', progress: 30 })

          // Always use deterministic chunking (content is already optimized for chunking)
          // AI-powered chunking is no longer needed since we generate structured content
          const chunks = await createDeterministicChunks(file.content, (progress) => {
              sendEvent('progress', { status: 'deterministic_chunking', progress: 30 + (progress * 0.4) })
            })

          console.log(`✅ Created ${chunks.length} chunks using deterministic chunking`)

          sendEvent('progress', { status: 'generating_embeddings', progress: 50 })

          // Generate embeddings for each chunk using REST API
          for (let i = 0; i < chunks.length; i++) {
            const chunk = chunks[i]

            // Validate chunk before processing
            if (!chunk.content || chunk.content.trim().length === 0) {
              console.warn(`Skipping empty chunk ${i}`)
              continue
            }

            // Truncate content if too long for embedding API (limit is ~20,000 characters)
            const maxContentLength = 15000 // Leave some buffer
            const contentForEmbedding = chunk.content.length > maxContentLength
              ? chunk.content.substring(0, maxContentLength) + '...'
              : chunk.content

            console.log(`Processing chunk ${i}: ${chunk.content.length} chars (${contentForEmbedding.length} for embedding)`)

            // Generate embeddings using REST API (v1beta endpoint)
            const embeddingResponse = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=${geminiApiKey}`,
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  model: 'models/gemini-embedding-001',
                  content: {
                    parts: [{ text: contentForEmbedding }]
                  },
                  taskType: 'RETRIEVAL_DOCUMENT',
              title: chunk.metadata.title || file.title,
            })
              }
            )

            if (!embeddingResponse.ok) {
              const errorData = await embeddingResponse.json()
              throw new Error(`Embedding API error: ${errorData.error?.message || embeddingResponse.statusText}`)
            }

            const embeddingData = await embeddingResponse.json()

            if (!embeddingData.embedding?.values) {
              throw new Error('No embedding returned from API')
            }

            const embedding = embeddingData.embedding.values
            const embeddingSmall = embedding.slice(0, 1024) // Take first 1024 dimensions

            // Insert chunk into database
            const { error: insertError } = await supabase
              .from('knowledge_chunks')
              .insert({
                knowledge_file_id: knowledgeFileId,
                chunk_index: chunk.index,
                content: chunk.content,
                metadata: chunk.metadata,
                embedding: `[${embedding.join(',')}]`,
                embedding_small: `[${embeddingSmall.join(',')}]`
                // Note: content_tsvector is auto-generated from content column via trigger
              })

            if (insertError) {
              throw new Error(`Failed to insert chunk ${i}: ${insertError.message}`)
            }

            // Send chunk event
            sendEvent('chunk', {
              index: chunk.index,
              content: chunk.content,
              metadata: chunk.metadata,
              progress: 50 + ((i + 1) / chunks.length) * 45
            })
          }

          // Build knowledge graph from chunks (TEMPORARILY DISABLED)
          // TODO: Re-enable when knowledge_entities and related tables are migrated
          // sendEvent('progress', { status: 'building_knowledge_graph', progress: 95 })

          // try {
          //   console.log('🔗 Building knowledge graph from chunks...')
          //   // ... knowledge graph code commented out ...
          // } catch (graphError) {
          //   console.error('Error building knowledge graph:', graphError)
          //   // Don't fail the entire operation if graph building fails
          // }

          // Update file status to completed
          await supabase
            .from('knowledge_files')
            .update({
              processing_status: 'completed',
              chunk_count: chunks.length
            })
            .eq('id', knowledgeFileId)

          sendEvent('complete', {
            totalChunks: chunks.length,
            success: true,
            progress: 100
          })

        } catch (error) {
          console.error('Error in chunk generation:', error)

          // Update file status to failed
          await supabase
            .from('knowledge_files')
            .update({ processing_status: 'failed' })
            .eq('id', knowledgeFileId)

          sendEvent('error', {
            error: error.message,
            success: false
          })
        } finally {
          controller.close()
        }
      }
    })

    return new Response(stream, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    })

  } catch (error) {
    console.error('Error in generate-chunks-stream:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

// Deterministic chunking - optimized for already-structured content
async function createDeterministicChunks(
  content: string,
  onProgress: (progress: number) => void
): Promise<ChunkData[]> {
  const chunks: ChunkData[] = []
  const lines = content.split('\n')
  let currentChunk = ''
  let chunkIndex = 0
  let currentTitle = ''
  let currentSection = 'Introduction'
  const minChunkSize = 150 // words
  const maxChunkSize = 600 // words
  const targetChunkSize = 350 // words
  const maxChunkChars = 10000 // characters (safety limit for embedding API)

  onProgress(0.1)

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]

    // Check for markdown headers (H2 and H3 for better section boundaries)
    const headerMatch = line.match(/^(#{2,3})\s+(.+)/)
    if (headerMatch) {
      const wordCount = currentChunk.trim().split(/\s+/).filter(w => w.length > 0).length

      // Save current chunk if it has enough content
      if (currentChunk.trim() && wordCount >= minChunkSize) {
        const chunkType = detectChunkType(currentChunk)
        chunks.push({
          index: chunkIndex++,
          content: currentChunk.trim(),
          metadata: {
            title: currentTitle || currentSection,
            section: currentSection,
            chunkType: chunkType,
            wordCount: wordCount,
            qualityScore: calculateQualityScore(currentChunk, wordCount, chunkType)
          }
        })
        currentChunk = ''
      }

      // Start new section
      currentTitle = headerMatch[2]
      currentSection = currentTitle
    }

    currentChunk += line + '\n'

    // Check if chunk is getting too long (by words or characters)
    const wordCount = currentChunk.trim().split(/\s+/).filter(w => w.length > 0).length
    const charCount = currentChunk.length

    if (wordCount > maxChunkSize || charCount > maxChunkChars) {
      // Try to split at paragraph boundary
      const paragraphs = currentChunk.split(/\n\n+/)
      if (paragraphs.length > 1) {
        // Save all but last paragraph
        const contentToSave = paragraphs.slice(0, -1).join('\n\n')
        const savedWordCount = contentToSave.split(/\s+/).filter(w => w.length > 0).length

        if (savedWordCount >= minChunkSize) {
          const chunkType = detectChunkType(contentToSave)
          chunks.push({
            index: chunkIndex++,
            content: contentToSave.trim(),
            metadata: {
              title: currentTitle || `${currentSection} (Part ${chunkIndex})`,
              section: currentSection,
              chunkType: chunkType,
              wordCount: savedWordCount,
              qualityScore: calculateQualityScore(contentToSave, savedWordCount, chunkType)
            }
          })

          // Keep last paragraph for next chunk
          currentChunk = paragraphs[paragraphs.length - 1]
          currentTitle = `${currentSection} (continued)`
        }
      }
    }

    onProgress(0.1 + (i / lines.length) * 0.8)
  }

  // Add final chunk
  const finalWordCount = currentChunk.trim().split(/\s+/).filter(w => w.length > 0).length
  if (currentChunk.trim() && finalWordCount >= minChunkSize / 2) { // Allow smaller final chunk
    const chunkType = detectChunkType(currentChunk)
    chunks.push({
      index: chunkIndex,
      content: currentChunk.trim(),
      metadata: {
        title: currentTitle || currentSection,
        section: currentSection,
        chunkType: chunkType,
        wordCount: finalWordCount,
        qualityScore: calculateQualityScore(currentChunk, finalWordCount, chunkType)
      }
    })
  }

  onProgress(1.0)

  // Final validation: ensure all chunks are within limits
  const validatedChunks = chunks.filter(chunk => {
    const wordCount = chunk.content.split(/\s+/).filter(w => w.length > 0).length
    const charCount = chunk.content.length

    if (wordCount < minChunkSize / 2) {
      console.warn(`Chunk ${chunk.index} too short: ${wordCount} words, skipping`)
      return false
    }

    if (charCount > maxChunkChars) {
      console.warn(`Chunk ${chunk.index} too long: ${charCount} chars, truncating`)
      chunk.content = chunk.content.substring(0, maxChunkChars) + '...'
      chunk.metadata.wordCount = chunk.content.split(/\s+/).filter(w => w.length > 0).length
    }

    return true
  })

  console.log(`Created ${validatedChunks.length} validated chunks from ${chunks.length} total`)
  return validatedChunks
}

// Helper function to detect chunk type
function detectChunkType(content: string): string {
  const hasHeader = /^#{1,6}\s/m.test(content)
  const hasList = /^[-*+]\s/m.test(content) || /^\d+\.\s/m.test(content)
  const hasCode = /```[\s\S]*?```/.test(content)

  if (hasCode) return 'code'
  if (hasHeader && hasList) return 'mixed'
  if (hasHeader) return 'header'
  if (hasList) return 'list'
  return 'paragraph'
}

// Helper function to calculate quality score
function calculateQualityScore(content: string, wordCount: number, chunkType: string): number {
  let score = 0.7 // Base score

  // Ideal word count (250-400)
  if (wordCount >= 250 && wordCount <= 400) {
    score += 0.15
  } else if (wordCount >= 150 && wordCount <= 600) {
    score += 0.1
  } else {
    score += 0.05
  }

  // Has clear structure
  if (/^#{2,3}\s/m.test(content)) {
    score += 0.1
  }

  // Not too fragmented
  const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0)
  if (sentences.length >= 3) {
    score += 0.05
  }

  return Math.min(score, 1.0)
}
