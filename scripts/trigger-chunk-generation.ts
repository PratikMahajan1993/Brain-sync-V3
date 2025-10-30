/**
 * Script to trigger chunk generation for existing knowledge files
 * Usage: npx tsx scripts/trigger-chunk-generation.ts
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://sawgfyqiibabenishnve.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNhd2dmeXFpaWJhYmVuaXNobnZlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA2MTk0MzEsImV4cCI6MjA3NjE5NTQzMX0.9yFKcdcth4-Lx3jEmt5IOVVA5QJj14JmVKaJmRKaBRA';

const supabase = createClient(supabaseUrl, supabaseKey);

interface KnowledgeFile {
  id: string;
  title: string;
  processing_status: string;
  chunk_count: number;
}

async function triggerChunkGeneration(fileId: string): Promise<void> {
  console.log(`\n🚀 Triggering chunk generation for file: ${fileId}`);

  try {
    const { data, error } = await supabase.functions.invoke('generate-chunks-stream', {
      body: {
        knowledgeFileId: fileId,
        forceRegenerate: false // Set to true to regenerate existing chunks
      }
    });

    if (error) {
      console.error(`❌ Error for file ${fileId}:`, error.message);
      return;
    }

    console.log(`✅ Chunk generation triggered successfully for: ${fileId}`);
  } catch (error) {
    console.error(`❌ Failed to trigger chunk generation for ${fileId}:`, error);
  }
}

async function processKnowledgeFiles(): Promise<void> {
  console.log('📋 Fetching knowledge files...\n');

  try {
    const { data: files, error } = await supabase
      .from('knowledge_files')
      .select('id, title, processing_status, chunk_count')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching knowledge files:', error);
      return;
    }

    if (!files || files.length === 0) {
      console.log('No knowledge files found in the database.');
      return;
    }

    console.log(`Found ${files.length} knowledge files:\n`);

    // Display files with their status
    files.forEach((file: KnowledgeFile, index: number) => {
      console.log(`${index + 1}. ${file.title}`);
      console.log(`   ID: ${file.id}`);
      console.log(`   Status: ${file.processing_status}`);
      console.log(`   Chunk Count: ${file.chunk_count}`);
      console.log('');
    });

    // Filter files that need chunk generation
    const filesNeedingChunks = files.filter(
      (file: KnowledgeFile) =>
        file.processing_status === 'pending' ||
        file.processing_status === 'completed' && file.chunk_count === 0
    );

    if (filesNeedingChunks.length === 0) {
      console.log('✅ All files already have chunks!');
      return;
    }

    console.log(`\n🎯 Found ${filesNeedingChunks.length} files needing chunk generation:\n`);
    filesNeedingChunks.forEach((file: KnowledgeFile, index: number) => {
      console.log(`${index + 1}. ${file.title} (${file.id})`);
    });

    // Ask for confirmation (in a real scenario, you'd use readline or similar)
    console.log('\n⏳ Processing files...\n');

    // Process each file sequentially to avoid rate limits
    for (const file of filesNeedingChunks) {
      await triggerChunkGeneration(file.id);
      // Small delay to avoid overwhelming the API
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    console.log('\n✅ All files processed!');

    // Show updated status
    console.log('\n📊 Updated status:\n');
    const { data: updatedFiles } = await supabase
      .from('knowledge_files')
      .select('id, title, processing_status, chunk_count')
      .in('id', filesNeedingChunks.map(f => f.id));

    updatedFiles?.forEach((file: KnowledgeFile) => {
      console.log(`${file.title}: ${file.processing_status} (${file.chunk_count} chunks)`);
    });

  } catch (error) {
    console.error('Error processing knowledge files:', error);
  }
}

// Run the script
processKnowledgeFiles()
  .then(() => {
    console.log('\n✨ Done!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });

export { processKnowledgeFiles, triggerChunkGeneration };

