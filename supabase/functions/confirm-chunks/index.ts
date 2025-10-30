import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { GoogleGenerativeAI } from 'https://esm.sh/@google/generative-ai@0.2.1';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface ConfirmChunksRequest {
  knowledgeFileId: string;
  chunks: Array<{
    chunk_index: number;
    content: string;
    metadata: any;
  }>;
}

interface ConfirmChunksResponse {
  success: boolean;
  chunksCreated: number;
  error?: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { knowledgeFileId, chunks }: ConfirmChunksRequest = await req.json()

    if (!knowledgeFileId || !chunks || !Array.isArray(chunks)) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'knowledgeFileId and chunks array are required'
        }),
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
    const genAI = new GoogleGenerativeAI(geminiApiKey)
    const model = genAI.getGenerativeModel({ model: 'gemini-embedding-001' })

    // Get the knowledge file for context
    const { data: file, error: fileError } = await supabase
      .from('knowledge_files')
      .select('title, content')
      .eq('id', knowledgeFileId)
      .single()

    if (fileError || !file) {
      throw new Error(`Failed to fetch knowledge file: ${fileError?.message || 'File not found'}`)
    }

    // Delete existing chunks for this file
    const { error: deleteError } = await supabase
      .from('knowledge_chunks')
      .delete()
      .eq('knowledge_file_id', knowledgeFileId)

    if (deleteError) {
      throw new Error(`Failed to delete existing chunks: ${deleteError.message}`)
    }

    // Generate embeddings for all chunks in batch
    console.log(`Generating embeddings for ${chunks.length} chunks...`)

    const chunkInserts = []

    for (const chunk of chunks) {
      try {
        // Generate embeddings
        const embeddingResult = await model.embedContent({
          content: chunk.content,
          taskType: 'retrieval_document',
          title: chunk.metadata?.title || file.title,
        })

        const embedding = embeddingResult.embedding.values
        const embeddingSmall = embedding.slice(0, 1024) // Take first 1024 dimensions

        chunkInserts.push({
          knowledge_file_id: knowledgeFileId,
          chunk_index: chunk.chunk_index,
          content: chunk.content,
          metadata: chunk.metadata || {},
          embedding: `[${embedding.join(',')}]`,
          embedding_small: `[${embeddingSmall.join(',')}]`,
          content_tsvector: chunk.content // Will be automatically converted to tsvector
        })
      } catch (embeddingError) {
        console.error(`Error generating embedding for chunk ${chunk.chunk_index}:`, embeddingError)
        // Continue with other chunks, but mark this one as failed
        chunkInserts.push({
          knowledge_file_id: knowledgeFileId,
          chunk_index: chunk.chunk_index,
          content: chunk.content,
          metadata: {
            ...chunk.metadata,
            embeddingError: embeddingError.message
          },
          embedding: null,
          embedding_small: null,
          content_tsvector: chunk.content
        })
      }
    }

    // Batch insert all chunks
    console.log(`Inserting ${chunkInserts.length} chunks...`)
    const { data: insertedChunks, error: insertError } = await supabase
      .from('knowledge_chunks')
      .insert(chunkInserts)
      .select('id')

    if (insertError) {
      throw new Error(`Failed to insert chunks: ${insertError.message}`)
    }

    // Update file status to completed
    const { error: updateError } = await supabase
      .from('knowledge_files')
      .update({
        processing_status: 'completed',
        chunk_count: insertedChunks?.length || 0
      })
      .eq('id', knowledgeFileId)

    if (updateError) {
      console.error('Failed to update file status:', updateError)
      // Don't throw here, chunks were created successfully
    }

    const response: ConfirmChunksResponse = {
      success: true,
      chunksCreated: insertedChunks?.length || 0
    }

    return new Response(
      JSON.stringify(response),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Error in confirm-chunks:', error)

    const response: ConfirmChunksResponse = {
      success: false,
      chunksCreated: 0,
      error: error.message
    }

    return new Response(
      JSON.stringify(response),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
