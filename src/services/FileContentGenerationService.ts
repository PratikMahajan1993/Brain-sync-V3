import type { KnowledgeFileTemplate } from '../types/qna-bootstrap';
import { StreamingAIService } from './StreamingAIService';

export class FileContentGenerationService {
  /**
   * Generate markdown content for a knowledge file
   */
  static async generateFileContent(
    fileTemplate: KnowledgeFileTemplate,
    projectContext: {
      projectName: string;
      projectMission: string;
      projectDescription?: string;
      coreFeatures?: string[];
      targetAudience?: string;
    },
    onChunk: (chunk: string) => void,
    onComplete: (fullContent: string) => void,
    onError: (error: Error) => void
  ): Promise<void> {
    const prompt = this.buildContentPrompt(fileTemplate, projectContext);

    await StreamingAIService.streamText(
      prompt,
      onChunk,
      onComplete,
      onError,
      12000 // 12K tokens for file content
    );
  }

  private static buildContentPrompt(
    fileTemplate: KnowledgeFileTemplate,
    projectContext: any
  ): string {
    const systemPrompt = `You are an expert knowledge architect. Generate well-structured markdown content optimized for semantic retrieval.

FORMATTING GUIDELINES:
- Use H2 headings (##) for major sections
- Use H3 headings (###) for subsections
- Each section should be 300-500 words (4-8 paragraphs)
- Start each section with 1-2 context-setting sentences
- Use bullet points or numbered lists for multi-item content
- Make each section self-contained and meaningful standalone
- Avoid overly long paragraphs (max 5-6 sentences)
- Use markdown formatting (bold, italic, code blocks) appropriately

CONTENT STRUCTURE:
1. Brief introduction (## Introduction) - 100-150 words
2. 3-6 major sections with clear H2 headings
3. Optional summary/conclusion at the end

RETURN ONLY the raw markdown content without code blocks or explanatory text.`;

    return `${systemPrompt}

---

Generate comprehensive markdown content for this knowledge file.

Project Context:
- Name: ${projectContext.projectName}
- Mission: ${projectContext.projectMission}
- Description: ${projectContext.projectDescription || 'N/A'}
- Core Features: ${projectContext.coreFeatures?.join(', ') || 'N/A'}
- Target Audience: ${projectContext.targetAudience || 'N/A'}

Knowledge File:
- Title: ${fileTemplate.title}
- Category: ${fileTemplate.category}
- Description: ${fileTemplate.description}

Requirements:
1. Create detailed, well-structured markdown content optimized for semantic chunking
2. Use clear H2 headings for main sections (aim for 3-6 sections)
3. Each section should be 300-500 words with clear subsections
4. Make each section self-contained so it can be retrieved independently
5. Be specific to the project context
6. Use professional, clear language
7. Include examples where relevant
8. Aim for 1000-2000 words total depending on category

IMPORTANT: This content will be automatically split into semantic chunks for AI retrieval. Ensure:
- Each section is meaningful on its own
- Clear boundaries between topics
- Consistent heading hierarchy
- No placeholder content

Return ONLY the markdown content, no explanations or meta-commentary.`;
  }
}




