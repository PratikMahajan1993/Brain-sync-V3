import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE',
};

interface ProcessFileRequest {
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

interface Chunk {
  content: string;
  metadata: {
    section?: string;
    isFullContent?: boolean;
    chunkType?: string;
  };
}

interface ProcessFileResponse {
  success: boolean;
  knowledgeFileId?: string;
  error?: string;
}

// Hybrid semantic chunking function (AI + deterministic)
async function createChunksWithAI(content: string, fileName: string, supabase: any, geminiApiKey: string): Promise<Chunk[]> {
  try {
    console.log('🧠 Using hybrid semantic chunking...');
    console.log(`📄 Content length: ${content.length} characters`);

    // Determine if content is complex enough for AI chunking
    const hasComplexStructure = /#{1,6}\s/.test(content); // Markdown headers
    const hasCodeBlocks = /```/.test(content);
    const hasLists = /^[-*+]\s/m.test(content) || /^\d+\.\s/m.test(content);
    const wordCount = content.split(/\s+/).length;

    const useAI = (hasComplexStructure || hasCodeBlocks || hasLists) && wordCount > 500;

    if (useAI) {
      console.log('🤖 Using AI chunking for complex document');
      return await createAISemanticChunks(content, fileName, geminiApiKey);
    } else {
      console.log('📝 Using deterministic chunking for simple document');
      return createDeterministicChunks(content);
    }

  } catch (error) {
    console.error('❌ Semantic chunking failed:', error);
    console.log('🔄 Falling back to simple chunking...');
    return createChunks(content, fileName);
  }
}

// AI-powered semantic chunking for complex documents
async function createAISemanticChunks(content: string, fileName: string, geminiApiKey: string): Promise<Chunk[]> {
  const maxChunkSize = 2000;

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

  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 4000 }
    })
  });

  if (!response.ok) {
    throw new Error(`Gemini API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  const responseText = data.candidates[0].content.parts[0].text;
  const cleanedResponse = responseText.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
  const chunks = JSON.parse(cleanedResponse);

  return chunks.map((chunk: any, index: number) => ({
    content: chunk.content || '',
    metadata: {
      section: chunk.title || `AI Chunk ${index + 1}`,
      chunkType: 'ai-semantic',
      reasoning: chunk.reasoning || 'AI semantic chunk',
      chunkSize: chunk.content?.length || 0
    }
  }));
}

// Deterministic semantic chunking for simple documents
function createDeterministicChunks(content: string): Chunk[] {
  const maxChunkSize = 2000;
  const chunks: Chunk[] = [];

  // Strategy 1: Split by markdown headers
  if (/#{1,6}\s/.test(content)) {
    return splitByMarkdownHeaders(content, maxChunkSize);
  }

  // Strategy 2: Split by paragraphs
  const paragraphs = content.split(/\n\n+/);
  let currentChunk = '';
  let chunkIndex = 0;

  for (const para of paragraphs) {
    if ((currentChunk + para).length > maxChunkSize && currentChunk.length > 0) {
      chunks.push({
        content: currentChunk.trim(),
        metadata: {
          section: extractTitle(currentChunk),
          chunkType: 'deterministic',
          reasoning: 'Paragraph boundary split',
          chunkSize: currentChunk.length
        }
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
      metadata: {
        section: extractTitle(currentChunk),
        chunkType: 'deterministic',
        reasoning: 'Final chunk',
        chunkSize: currentChunk.length
      }
    });
  }

  return chunks;
}

// Split by markdown headers (preserves structure)
function splitByMarkdownHeaders(content: string, maxSize: number): Chunk[] {
  const chunks: Chunk[] = [];
  const sections = content.split(/(?=^#{1,6}\s)/m);

  let currentChunk = '';
  let chunkIndex = 0;

  for (const section of sections) {
    if ((currentChunk + section).length > maxSize && currentChunk.length > 0) {
      chunks.push({
        content: currentChunk.trim(),
        metadata: {
          section: extractMarkdownTitle(currentChunk),
          chunkType: 'markdown-semantic',
          reasoning: 'Markdown section boundary',
          chunkSize: currentChunk.length
        }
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
      metadata: {
        section: extractMarkdownTitle(currentChunk),
        chunkType: 'markdown-semantic',
        reasoning: 'Final section',
        chunkSize: currentChunk.length
      }
    });
  }

  return chunks;
}

function extractMarkdownTitle(content: string): string {
  const match = content.match(/^#{1,6}\s+(.+)$/m);
  return match ? match[1].trim() : extractTitle(content);
}

function extractTitle(content: string): string {
  const firstLine = content.split('\n')[0].trim();
  return firstLine.substring(0, 50);
}

// Fallback chunking function for when AI fails
function createChunks(content: string, fileName: string): Chunk[] {
  const chunks: Chunk[] = [];
  const maxChunkSize = 2000; // Optimal size for embeddings and context
  const minChunkSize = 200; // Minimum meaningful chunk size

  // Split by markdown headers (##, ###, ####)
  const sections = content.split(/(?=^#{2,4}\s)/m);

  console.log(`📊 Found ${sections.length} sections in content`);

  for (let i = 0; i < sections.length; i++) {
    const section = sections[i].trim();
    if (!section) continue;

    // Extract section title
    const titleMatch = section.match(/^(#{2,4})\s+(.+)$/m);
    const sectionTitle = titleMatch ? titleMatch[2] : `Section ${i + 1}`;

    if (section.length <= maxChunkSize) {
      // Section fits in one chunk
      chunks.push({
        content: section,
        metadata: {
          section: sectionTitle,
          chunkType: 'section'
        }
      });
    } else {
      // Split large section into smaller chunks
      const sectionChunks = splitLargeSection(section, sectionTitle, maxChunkSize, minChunkSize);
      chunks.push(...sectionChunks);
    }
  }

  // If no sections found or content is small, create single chunk
  if (chunks.length === 0) {
    chunks.push({
      content: content,
      metadata: {
        isFullContent: true,
        chunkType: 'document'
      }
    });
  }

  console.log(`📊 Created ${chunks.length} chunks total`);
  return chunks;
}

// Split large sections into smaller chunks while preserving context
function splitLargeSection(section: string, sectionTitle: string, maxSize: number, minSize: number): Chunk[] {
  const chunks: Chunk[] = [];
  const lines = section.split('\n');
  let currentChunk = '';
  let chunkIndex = 0;

  for (const line of lines) {
    // If adding this line would exceed max size, create a chunk
    if (currentChunk.length + line.length + 1 > maxSize && currentChunk.length >= minSize) {
      chunks.push({
        content: currentChunk.trim(),
        metadata: {
          section: `${sectionTitle} (Part ${chunkIndex + 1})`,
          chunkType: 'section-part'
        }
      });
      currentChunk = line;
      chunkIndex++;
    } else {
      currentChunk += (currentChunk ? '\n' : '') + line;
    }
  }

  // Add remaining content as final chunk
  if (currentChunk.trim()) {
    chunks.push({
      content: currentChunk.trim(),
      metadata: {
        section: chunkIndex > 0 ? `${sectionTitle} (Part ${chunkIndex + 1})` : sectionTitle,
        chunkType: chunkIndex > 0 ? 'section-part' : 'section'
      }
    });
  }

  return chunks;
}

// Generate embedding using Gemini API
async function generateEmbedding(text: string, apiKey: string): Promise<number[] | null> {
  try {
    console.log(`🔍 Generating embedding for text (${text.length} chars)...`);
    console.log(`🔑 Using API key: ${apiKey ? apiKey.substring(0, 10) + '...' : 'NULL'}`);

    const requestBody = {
      model: 'models/gemini-embedding-001',
      content: {
        parts: [{
          text: text.trim()
        }]
      },
      taskType: 'RETRIEVAL_DOCUMENT',
      outputDimensionality: 3072 // Explicitly request full dimensions
    };

    console.log('📤 Sending embedding request to Gemini API...');
    console.log('📤 Request body:', JSON.stringify(requestBody, null, 2));

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody)
    });

    console.log(`📥 Gemini API response status: ${response.status} ${response.statusText}`);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Embedding API error:', response.status, response.statusText);
      console.error('❌ Error response body:', errorText);
      return null;
    }

    const data = await response.json();
    console.log('📥 Gemini API response data:', JSON.stringify(data, null, 2));

    const embedding = data.embedding?.values;

    if (!embedding || !Array.isArray(embedding)) {
      console.error('❌ Invalid embedding response:', data);
      return null;
    }

    console.log(`✅ Generated embedding with ${embedding.length} dimensions`);
    return embedding;

  } catch (error) {
    console.error('❌ Error generating embedding:', error);
    console.error('❌ Error details:', error instanceof Error ? error.message : 'Unknown error');
    return null;
  }
}

Deno.serve(async (req: Request) => {
  console.log('🚀 Edge Function process-file called:', {
    method: req.method,
    url: req.url,
    headers: Object.fromEntries(req.headers.entries())
  });

  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    console.log('✅ Handling CORS preflight request');
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    console.log('📖 Reading request body...');
    const requestBody = await req.json();
    console.log('✅ Request body received:', {
      projectId: requestBody.projectId,
      fileName: requestBody.fileName,
      fileType: requestBody.fileType,
      fileSize: requestBody.fileSize,
      fileContentLength: requestBody.fileContent?.length || 0,
      fileHash: requestBody.fileHash?.substring(0, 10) + '...' || 'missing',
      summary: requestBody.summary ? '✅ Provided' : '❌ Missing',
      tags: requestBody.tags?.length || 0
    });

    const {
      projectId,
      fileName,
      fileType,
      fileSize,
      fileContent,
      fileHash,
      summary,
      tags,
      originalFileName,
      originalFileType
    }: ProcessFileRequest = requestBody;

    console.log('🔍 Validating request parameters...');

    // Validate required fields
    if (!projectId || !fileName || !fileType || !fileContent || !fileHash) {
      console.error('❌ Missing required fields:', {
        projectId: !!projectId,
        fileName: !!fileName,
        fileType: !!fileType,
        fileContent: !!fileContent,
        fileHash: !!fileHash
      });
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Missing required fields: projectId, fileName, fileType, fileContent, fileHash'
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('✅ Request validation passed');

    // Get Supabase client
    console.log('🔧 Setting up Supabase client...');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    console.log('🔍 Environment check:', {
      supabaseUrl: supabaseUrl ? '✅ Set' : '❌ Missing',
      supabaseServiceKey: supabaseServiceKey ? '✅ Set' : '❌ Missing'
    });

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error('❌ Missing Supabase configuration');
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Server configuration error'
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create Supabase client with service role key
    console.log('🔗 Creating Supabase client...');
    const supabase = (await import('https://esm.sh/@supabase/supabase-js@2')).createClient(
      supabaseUrl,
      supabaseServiceKey
    );
    console.log('✅ Supabase client created');

    // Get Gemini API key from Supabase secrets
    console.log('🔑 Retrieving Gemini API key...');
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');

    if (!geminiApiKey) {
      console.error('❌ No Gemini API key found in environment variables');
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Gemini API key not found in environment variables'
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('✅ Gemini API key retrieved');

    // Create knowledge file directly (simplified approach)
    console.log('📝 Creating knowledge file...');

    const knowledgeFileData = {
      project_id: projectId,
      title: fileName.replace(/\.[^/.]+$/, ''), // Remove extension
      content: fileContent,
      file_type: fileType,
      file_size: fileSize,
      file_hash: fileHash,
      processing_status: 'completed',
      chunk_count: 0, // Will be updated when chunks are created
      embedding_model: 'gemini-embedding-001',
      embedding_dimensions: 3072,
      tags: tags || [],
      summary: summary || fileContent.substring(0, 200) + (fileContent.length > 200 ? '...' : ''),
      metadata: {
        originalFileName: originalFileName || fileName,
        originalFileType: originalFileType || fileType,
        processedBy: 'gemini-2.5-flash',
        processingTimestamp: new Date().toISOString()
      }
    };

    console.log('📤 Inserting knowledge file:', {
      ...knowledgeFileData,
      content: `[${fileContent.length} chars]`,
      file_hash: fileHash.substring(0, 10) + '...'
    });

    const { data: knowledgeFile, error: knowledgeError } = await supabase
      .from('knowledge_files')
      .insert(knowledgeFileData)
      .select()
      .single();

    if (knowledgeError) {
      console.error('❌ Error creating knowledge file:', knowledgeError);
      return new Response(
        JSON.stringify({
          success: false,
          error: `Failed to create knowledge file: ${knowledgeError.message}`
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('✅ Knowledge file created successfully:', knowledgeFile.id);

    // Create properly chunked content using AI
    console.log('📝 Creating knowledge chunks with AI...');

    const chunks = await createChunksWithAI(fileContent, fileName, supabase, geminiApiKey);
    console.log(`📊 Created ${chunks.length} chunks from content (${fileContent.length} chars)`);

    let chunkCount = 0;
    const chunkErrors: string[] = [];

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];

      const chunkData = {
        knowledge_file_id: knowledgeFile.id,
        chunk_index: i,
        content: chunk.content,
        metadata: {
          ...chunk.metadata,
          chunkSize: chunk.content.length,
          contentType: 'markdown',
          processedBy: 'gemini-2.5-flash',
          processingTimestamp: new Date().toISOString()
        }
      };

      const { data: chunkResult, error: chunkError } = await supabase
        .from('knowledge_chunks')
        .insert(chunkData)
        .select()
        .single();

      if (chunkError) {
        console.error(`❌ Error creating chunk ${i}:`, chunkError);
        chunkErrors.push(`Chunk ${i}: ${chunkError.message}`);
      } else {
        console.log(`✅ Chunk ${i} created successfully:`, chunkResult.id);
        chunkCount++;
      }
    }

    // Update chunk count in knowledge file
    if (chunkCount > 0) {
      const { error: updateError } = await supabase
        .from('knowledge_files')
        .update({ chunk_count: chunkCount })
        .eq('id', knowledgeFile.id);

      if (updateError) {
        console.error('❌ Error updating chunk count:', updateError);
      } else {
        console.log(`✅ Updated chunk count to ${chunkCount}`);
      }
    }

    if (chunkErrors.length > 0) {
      console.log('⚠️ Some chunks failed to create:', chunkErrors);
    }

    // Generate embeddings for the knowledge file and chunks
    console.log('🧠 Generating embeddings...');
    console.log('🔑 API Key available:', geminiApiKey ? 'YES' : 'NO');
    console.log('🔑 API Key length:', geminiApiKey?.length || 0);

    try {
      // Generate file-level embedding
      console.log('📄 Generating file-level embedding...');
      console.log('📄 File content length:', fileContent.length);

      const fileEmbedding = await generateEmbedding(fileContent, geminiApiKey);
      console.log('📄 File embedding result:', fileEmbedding ? `Generated (${fileEmbedding.length} dims)` : 'FAILED');

      if (fileEmbedding) {
        if (fileEmbedding.length !== 3072) {
          console.error(`❌ File embedding has ${fileEmbedding.length} dimensions; expected 3072`);
        }
        const { error: fileEmbeddingError } = await supabase
          .from('knowledge_files')
          .update({
            embedding: fileEmbedding,
            embedding_small: Array.isArray(fileEmbedding) ? fileEmbedding.slice(0, 1024) : null,
            embedding_model: 'gemini-embedding-001',
            embedding_dimensions: fileEmbedding.length
          })
          .eq('id', knowledgeFile.id);

        if (fileEmbeddingError) {
          console.error('❌ Error updating file embedding:', fileEmbeddingError);
        } else {
          console.log('✅ File embedding generated and saved successfully');
        }
      } else {
        console.error('❌ File embedding generation returned null');
      }

      // Generate chunk-level embeddings
      console.log('📝 Generating chunk-level embeddings...');
      let embeddingCount = 0;

      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        const chunkEmbedding = await generateEmbedding(chunk.content, geminiApiKey);

        if (chunkEmbedding) {
          if (chunkEmbedding.length !== 3072) {
            console.error(`❌ Chunk ${i} embedding has ${chunkEmbedding.length} dimensions; expected 3072`);
          }
          const { error: chunkEmbeddingError } = await supabase
            .from('knowledge_chunks')
            .update({
              embedding: chunkEmbedding,
              embedding_small: Array.isArray(chunkEmbedding) ? chunkEmbedding.slice(0, 1024) : null
            })
            .eq('knowledge_file_id', knowledgeFile.id)
            .eq('chunk_index', i);

          if (chunkEmbeddingError) {
            console.error(`❌ Error updating chunk ${i} embedding:`, chunkEmbeddingError);
          } else {
            console.log(`✅ Chunk ${i} embedding generated successfully`);
            embeddingCount++;
          }
        }
      }

      console.log(`🎉 Generated ${embeddingCount} chunk embeddings`);

    } catch (embeddingError) {
      console.error('❌ Error generating embeddings:', embeddingError);
      console.log('⚠️ Continuing without embeddings - they can be generated later');
    }

    const response: ProcessFileResponse = {
      success: true,
      knowledgeFileId: knowledgeFile.id
    };

    console.log('🎉 Processing completed successfully');

    return new Response(
      JSON.stringify(response),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ Error in process-file function:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: `Internal server error: ${error instanceof Error ? error.message : 'Unknown error'}`
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

