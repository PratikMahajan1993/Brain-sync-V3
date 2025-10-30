import { EmbeddingService } from './EmbeddingService';
import { supabase } from './supabase';

export class EmbeddingConsistencyService {
  private static hasRunForProject: Record<string, boolean> = {};

  // Public entrypoint: verify embeddings and backfill small vectors
  static async verifyAndBackfill(projectId: string): Promise<void> {
    if (!projectId) return;
    if (this.hasRunForProject[projectId]) return;

    try {
      // 1) Files: ensure full (3072) and small (1024)
      const { data: files, error: filesErr } = await supabase
        .from('knowledge_files')
        .select('id, title, content, summary, tags, embedding, embedding_small, embedding_dimensions')
        .eq('project_id', projectId);
      if (filesErr) throw filesErr;

      for (const f of files || []) {
        // Regenerate full embedding when missing or wrong dimension
        const needsFull = !Array.isArray(f.embedding) || (f.embedding_dimensions !== 3072);
        if (needsFull) {
          const text = f.content as string;
          const full = (await EmbeddingService.generateEmbedding(text, { dimensions: 3072 })).embedding;
          await supabase.from('knowledge_files').update({
            embedding: full,
            embedding_dimensions: full.length,
            embedding_model: 'gemini-embedding-001',
          }).eq('id', f.id);
          f.embedding = full;
        }

        // Ensure small
        const hasSmall = Array.isArray(f.embedding_small);
        if (!hasSmall && Array.isArray(f.embedding)) {
          const small = (f.embedding as number[]).slice(0, 1024);
          await supabase.from('knowledge_files').update({ embedding_small: small }).eq('id', f.id);
        }
      }

      // 2) Chunks: ensure full and small
      const { data: chunks, error: chErr } = await supabase
        .from('knowledge_chunks')
        .select('id, knowledge_file_id, content, embedding, embedding_small')
        .in('knowledge_file_id', (files || []).map(f => f.id));
      if (chErr) throw chErr;

      for (const c of chunks || []) {
        const hasFull = Array.isArray(c.embedding) && (c.embedding as number[]).length === 3072;
        if (!hasFull) {
          const full = (await EmbeddingService.generateEmbedding(c.content, { dimensions: 3072 })).embedding;
          await supabase.from('knowledge_chunks').update({ embedding: full }).eq('id', c.id);
          c.embedding = full;
        }
        const hasSmall = Array.isArray(c.embedding_small);
        if (!hasSmall && Array.isArray(c.embedding)) {
          const small = (c.embedding as number[]).slice(0, 1024);
          await supabase.from('knowledge_chunks').update({ embedding_small: small }).eq('id', c.id);
        }
      }

      this.hasRunForProject[projectId] = true;
    } catch (error) {
      console.error('EmbeddingConsistencyService.verifyAndBackfill error:', error);
    }
  }
}


