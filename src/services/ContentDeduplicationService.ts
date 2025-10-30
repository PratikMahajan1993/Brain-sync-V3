/**
 * Content Deduplication Service
 * Handles multi-level content deduplication using SHA-256, SimHash, and semantic similarity
 */

import crypto from 'crypto';
import { supabase } from './supabase';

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
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.VITE_GEMINI_API_KEY}`,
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
