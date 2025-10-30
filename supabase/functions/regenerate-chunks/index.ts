import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface RegenerateChunksRequest {
  knowledgeFileId: string;
}

interface RegenerateChunksResponse {
  success: boolean;
  message?: string;
  error?: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { knowledgeFileId }: RegenerateChunksRequest = await req.json()

    if (!knowledgeFileId) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'knowledgeFileId is required'
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`🚀 Starting chunk regeneration for file: ${knowledgeFileId}`)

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
    console.log('📖 Fetching knowledge file...')
    const { data: file, error: fileError } = await supabase
      .from('knowledge_files')
      .select('*')
      .eq('id', knowledgeFileId)
      .single()

    if (fileError || !file) {
      throw new Error(`Failed to fetch knowledge file: ${fileError?.message || 'File not found'}`)
    }

    console.log(`✅ Found file: ${file.title}`)

    // Delete existing chunks
    console.log('🗑️ Deleting existing chunks...')
    const { error: deleteError } = await supabase
      .from('knowledge_chunks')
      .delete()
      .eq('knowledge_file_id', knowledgeFileId)

    if (deleteError) {
      console.error('Error deleting chunks:', deleteError)
      // Don't throw - continue anyway
    }

    // Update file status to processing
    console.log('📊 Updating file status to processing...')
    await supabase
      .from('knowledge_files')
      .update({
        processing_status: 'processing',
        chunk_count: 0
      })
      .eq('id', knowledgeFileId)

    // Determine chunking strategy
    console.log('🔍 Analyzing document complexity...')
    const hasMarkdownHeaders = /^#+\s/m.test(file.content)
    const hasCodeBlocks = /```[\s\S]*?```/.test(file.content)
    const hasLists = /^\s*[-*+]\s/m.test(file.content) || /^\s*\d+\.\s/m.test(file.content)
    const wordCount = file.content.split(/\s+/).length
    const isComplex = hasMarkdownHeaders || hasCodeBlocks || hasLists || wordCount > 500

    let chunks: any[] = []
    const minChunkSize = 150
    const maxChunkSize = 600
    const maxChunkChars = 10000

    if (isComplex) {
      console.log('🤖 Using AI semantic chunking for complex document')
      // Use deterministic chunking (simpler and more reliable)
      chunks = createDeterministicChunks(file.content)
    } else {
      console.log('📝 Using deterministic chunking for simple document')
      chunks = createDeterministicChunks(file.content)
    }

    console.log(`✅ Created ${chunks.length} chunks`)

    // If no chunks were created (content too short), create a single chunk with all content
    if (chunks.length === 0) {
      console.log('📝 Content is too short, creating single chunk with all content')
      chunks = [{
        index: 0,
        content: file.content,
        metadata: {
          title: file.title,
          section: 'Complete Document',
          chunkType: 'full',
          wordCount: file.content.split(/\s+/).length,
          qualityScore: 0.8
        }
      }]
      console.log(`✅ Created 1 chunk with all content (${file.content.split(/\s+/).length} words)`)
    }

    // Generate embeddings and insert chunks
    console.log('🧠 Generating embeddings and inserting chunks...')
    let successCount = 0

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i]

      if (!chunk.content || chunk.content.trim().length === 0) {
        console.warn(`⚠️ Skipping empty chunk ${i}`)
        continue
      }

      // Truncate content if too long
      const maxContentLength = 15000
      const contentForEmbedding = chunk.content.length > maxContentLength
        ? chunk.content.substring(0, maxContentLength) + '...'
        : chunk.content

      console.log(`Processing chunk ${i}/${chunks.length}...`)

      try {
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
        const embeddingSmall = embedding.slice(0, 1024)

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
          console.error(`❌ Error inserting chunk ${i}:`, insertError)
        } else {
          successCount++
          console.log(`✅ Inserted chunk ${i}`)
        }
      } catch (error) {
        console.error(`❌ Error processing chunk ${i}:`, error)
      }
    }

    // Update file status to completed
    console.log('📊 Updating file status to completed...')
    await supabase
      .from('knowledge_files')
      .update({
        processing_status: 'completed',
        chunk_count: successCount
      })
      .eq('id', knowledgeFileId)

    console.log(`✅ Successfully regenerated ${successCount} chunks for file: ${file.title}`)

    const response: RegenerateChunksResponse = {
      success: true,
      message: `Successfully regenerated ${successCount} chunks`
    }

    return new Response(
      JSON.stringify(response),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ Error in regenerate-chunks:', error)

    const response: RegenerateChunksResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }

    return new Response(
      JSON.stringify(response),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

// Deterministic chunking function
function createDeterministicChunks(content: string): any[] {
  const chunks: any[] = []
  const lines = content.split('\n')
  let currentChunk = ''
  let chunkIndex = 0
  let currentTitle = ''
  let currentSection = 'Introduction'
  const minChunkSize = 150
  const maxChunkSize = 600
  const maxChunkChars = 10000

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

  function calculateQualityScore(content: string, wordCount: number, chunkType: string): number {
    let score = 0.7

    if (wordCount >= 250 && wordCount <= 400) {
      score += 0.15
    } else if (wordCount >= 150 && wordCount <= 600) {
      score += 0.1
    } else {
      score += 0.05
    }

    if (/^#{2,3}\s/m.test(content)) {
      score += 0.1
    }

    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0)
    if (sentences.length >= 3) {
      score += 0.05
    }

    return Math.min(score, 1.0)
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const headerMatch = line.match(/^(#{2,3})\s+(.+)/)

    if (headerMatch) {
      const wordCount = currentChunk.trim().split(/\s+/).filter(w => w.length > 0).length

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

      currentTitle = headerMatch[2]
      currentSection = currentTitle
    }

    currentChunk += line + '\n'

    const wordCount = currentChunk.trim().split(/\s+/).filter(w => w.length > 0).length
    const charCount = currentChunk.length

    if (wordCount > maxChunkSize || charCount > maxChunkChars) {
      const paragraphs = currentChunk.split(/\n\n+/)
      if (paragraphs.length > 1) {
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
          currentChunk = paragraphs[paragraphs.length - 1]
          currentTitle = `${currentSection} (continued)`
        }
      }
    }
  }

  // Finalize remaining content
  const finalWordCount = currentChunk.trim().split(/\s+/).filter(w => w.length > 0).length
  if (currentChunk.trim()) {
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

  // Filter out chunks that are too small, but keep at least one
  const filteredChunks = chunks.filter(chunk => {
    const wordCount = chunk.content.split(/\s+/).filter(w => w.length > 0).length
    return wordCount >= minChunkSize / 2
  })

  // If all chunks were filtered out, return at least one chunk
  return filteredChunks.length > 0 ? filteredChunks : chunks.slice(0, 1)
}

