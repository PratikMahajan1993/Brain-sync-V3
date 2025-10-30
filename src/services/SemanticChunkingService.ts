/**
 * Semantic Chunking Service
 * Handles hybrid AI/deterministic semantic chunking with markdown and code preservation
 */

export interface SemanticChunk {
  content: string;
  title: string;
  reasoning: string;
  startIndex: number;
  endIndex: number;
}

export class SemanticChunkingService {

  // Hybrid approach: AI chunking for complex docs, deterministic for simple ones
  static async chunkContent(
    content: string,
    fileName: string,
    options: {
      maxChunkSize?: number;
      useAI?: boolean;
      preserveMarkdown?: boolean;
      preserveCode?: boolean;
    } = {}
  ): Promise<SemanticChunk[]> {
    const useAI = options.useAI ?? this.shouldUseAI(content);

    if (useAI) {
      return await this.aiSemanticChunking(content, fileName, options);
    } else {
      return await this.deterministicSemanticChunking(content, options);
    }
  }

  // Determine if content is complex enough to warrant AI chunking
  private static shouldUseAI(content: string): boolean {
    const hasComplexStructure = /#{1,6}\s/.test(content); // Markdown headers
    const hasCodeBlocks = /```/.test(content);
    const hasLists = /^[-*+]\s/m.test(content) || /^\d+\.\s/m.test(content);
    const wordCount = content.split(/\s+/).length;

    return (hasComplexStructure || hasCodeBlocks || hasLists) && wordCount > 500;
  }

  // AI-powered semantic chunking (for complex documents)
  private static async aiSemanticChunking(
    content: string,
    fileName: string,
    options: any
  ): Promise<SemanticChunk[]> {
    const maxChunkSize = options.maxChunkSize || 2000;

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

    try {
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
      const responseText = data.candidates[0].content.parts[0].text;
      const chunks = JSON.parse(this.cleanJsonResponse(responseText));

      return chunks.map((chunk: any, index: number) => ({
        ...chunk,
        startIndex: index,
        endIndex: index
      }));
    } catch (error) {
      console.error('AI semantic chunking failed, falling back to deterministic:', error);
      return this.deterministicSemanticChunking(content, options);
    }
  }

  // Deterministic semantic chunking (for simple documents)
  private static async deterministicSemanticChunking(
    content: string,
    options: any
  ): Promise<SemanticChunk[]> {
    const maxChunkSize = options.maxChunkSize || 2000;
    const chunks: SemanticChunk[] = [];

    // Strategy 1: Split by markdown headers
    if (options.preserveMarkdown && /#{1,6}\s/.test(content)) {
      return this.splitByMarkdownHeaders(content, maxChunkSize);
    }

    // Strategy 2: Split by paragraphs
    const paragraphs = content.split(/\n\n+/);
    let currentChunk = '';
    let chunkIndex = 0;

    for (const para of paragraphs) {
      if ((currentChunk + para).length > maxChunkSize && currentChunk.length > 0) {
        chunks.push({
          content: currentChunk.trim(),
          title: this.extractTitle(currentChunk),
          reasoning: 'Paragraph boundary split',
          startIndex: chunkIndex,
          endIndex: chunkIndex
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
        title: this.extractTitle(currentChunk),
        reasoning: 'Final chunk',
        startIndex: chunkIndex,
        endIndex: chunkIndex
      });
    }

    return chunks;
  }

  // Split by markdown headers (preserves structure)
  private static splitByMarkdownHeaders(content: string, maxSize: number): SemanticChunk[] {
    const chunks: SemanticChunk[] = [];
    const sections = content.split(/(?=^#{1,6}\s)/m);

    let currentChunk = '';
    let chunkIndex = 0;

    for (const section of sections) {
      if ((currentChunk + section).length > maxSize && currentChunk.length > 0) {
        chunks.push({
          content: currentChunk.trim(),
          title: this.extractMarkdownTitle(currentChunk),
          reasoning: 'Markdown section boundary',
          startIndex: chunkIndex,
          endIndex: chunkIndex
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
        title: this.extractMarkdownTitle(currentChunk),
        reasoning: 'Final section',
        startIndex: chunkIndex,
        endIndex: chunkIndex
      });
    }

    return chunks;
  }

  private static extractMarkdownTitle(content: string): string {
    const match = content.match(/^#{1,6}\s+(.+)$/m);
    return match ? match[1].trim() : this.extractTitle(content);
  }

  private static extractTitle(content: string): string {
    const firstLine = content.split('\n')[0].trim();
    return firstLine.substring(0, 50);
  }

  private static cleanJsonResponse(response: string): string {
    return response.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
  }
}
