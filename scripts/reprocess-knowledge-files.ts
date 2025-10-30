/**
 * Script to reprocess existing knowledge files that were created without chunks
 * This will call the Edge Function to create semantic chunks and embeddings
 */

import { supabase } from '../src/services/supabase';

interface KnowledgeFile {
  id: string;
  title: string;
  content: string;
  file_type: string;
  file_size: number | null;
  project_id: string;
}

async function reprocessKnowledgeFiles() {
  console.log('🔄 Starting reprocessing of knowledge files without chunks...');

  try {
    // Get all knowledge files that have no chunks
    console.log('🔍 Fetching files with chunk_count = 0...');
    const { data: files, error: fetchError } = await supabase
      .from('knowledge_files')
      .select('*')
      .eq('chunk_count', 0)
      .not('content', 'is', null);

    console.log('🔍 Query executed. Files found:', files?.length || 0);
    console.log('🔍 Error:', fetchError);

    if (files && files.length > 0) {
      console.log('📝 Files with chunk_count = 0:');
      files.forEach(file => console.log(`  - ${file.title} (chunk_count: ${file.chunk_count})`));
    }

    if (fetchError) {
      console.error('❌ Error fetching files:', fetchError);
      return;
    }

    if (!files || files.length === 0) {
      console.log('✅ No files need reprocessing');
      return;
    }

    console.log(`📝 Found ${files.length} files to reprocess:`);
    files.forEach(file => console.log(`  - ${file.title}`));

    // Process each file through the Edge Function
    for (const file of files) {
      console.log(`\n🔄 Processing: ${file.title}`);

      try {
        // Generate file hash
        const fileHash = await generateFileHash(file.content);

        // Call the Edge Function
        const { data: result, error: processError } = await supabase.functions.invoke('process-file', {
          body: {
            projectId: file.project_id,
            fileName: file.title,
            fileType: file.file_type || 'text/markdown',
            fileContent: file.content,
            fileSize: file.content.length,
            fileHash: fileHash,
            summary: file.content.substring(0, 200) + (file.content.length > 200 ? '...' : ''),
            tags: [],
            originalFileName: file.title,
            originalFileType: file.file_type || 'text/markdown'
          }
        });

        if (processError) {
          console.error(`❌ Error processing ${file.title}:`, processError);
          continue;
        }

        if (!result || !result.success) {
          console.error(`❌ Processing failed for ${file.title}:`, result?.error);
          continue;
        }

        console.log(`✅ Successfully processed: ${file.title}`);

        // Wait a bit to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));

      } catch (error) {
        console.error(`❌ Error processing ${file.title}:`, error);
      }
    }

    console.log('\n🎉 Reprocessing completed!');

    // Verify the results
    await verifyReprocessingResults();

  } catch (error) {
    console.error('❌ Reprocessing failed:', error);
  }
}

async function generateFileHash(content: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(content);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

async function verifyReprocessingResults() {
  console.log('\n🔍 Verifying reprocessing results...');

  const { data: files, error } = await supabase
    .from('knowledge_files')
    .select(`
      id,
      title,
      chunk_count,
      processing_status
    `)
    .not('content', 'is', null);

  if (error) {
    console.error('❌ Error verifying results:', error);
    return;
  }

  console.log('\n📊 Final Results:');
  console.log('================');

  files?.forEach(file => {
    const status = file.chunk_count > 0 ? '✅' : '❌';
    console.log(`${status} ${file.title}: ${file.chunk_count} chunks (${file.processing_status})`);
  });

  const totalFiles = files?.length || 0;
  const filesWithChunks = files?.filter(f => f.chunk_count > 0).length || 0;

  console.log(`\n📈 Summary: ${filesWithChunks}/${totalFiles} files have chunks`);
}

// Run the reprocessing
reprocessKnowledgeFiles().catch(console.error);
