/**
 * Backfill Script for Dual-Track Embeddings
 * Updates existing knowledge files to have dual-track embeddings (3072 + 1024)
 */

import { EmbeddingService } from './src/services/EmbeddingService';
import { supabase } from './src/services/supabase';

async function backfillEmbeddings() {
  console.log('Starting backfill of dual-track embeddings...');

  try {
    // Get files that need backfilling (missing embedding_small)
    const { data: files, error } = await supabase
      .from('knowledge_files')
      .select('id, content, title')
      .is('embedding_small', null)
      .not('embedding', 'is', null)
      .limit(100);

    if (error) {
      console.error('Error fetching files:', error);
      return;
    }

    if (!files || files.length === 0) {
      console.log('No files need backfilling');
      return;
    }

    console.log(`Found ${files.length} files to backfill`);

    for (const file of files) {
      try {
        console.log(`Processing file: ${file.title} (${file.id})`);

        // Generate dual-track embeddings
        const embeddingResult = await EmbeddingService.generateEmbedding(file.content);

        // Update file with both embeddings
        const { error: updateError } = await supabase
          .from('knowledge_files')
          .update({
            embedding: embeddingResult.embedding,
            embedding_small: embeddingResult.embeddingSmall,
            embedding_dimensions: 3072
          })
          .eq('id', file.id);

        if (updateError) {
          console.error(`Error updating file ${file.id}:`, updateError);
        } else {
          console.log(`✅ Backfilled file ${file.id}`);
        }

        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));

      } catch (error) {
        console.error(`Error processing file ${file.id}:`, error);
      }
    }

    console.log('Backfill completed');

  } catch (error) {
    console.error('Backfill script error:', error);
  }
}

// Run the backfill
backfillEmbeddings();
