import type { BootstrapKnowledgeFile } from '../types/bootstrap';
import type { GeminiFunctionCall } from '../types/synapse-knowledge-chat';

type GeminiPart = { text?: string; functionCall?: { name: string; args: any } };

export class SynapseGeminiClient {
  private static getApiKey(): string {
    const key = (import.meta as any).env?.VITE_GEMINI_API_KEY;
    if (!key) throw new Error('Gemini API key not found (VITE_GEMINI_API_KEY)');
    return key;
  }

  private static readonly MODEL = 'gemini-2.5-flash';

  // Function declarations for Gemini function calling
  private static readonly FUNCTION_DECLARATIONS = [
    {
      name: 'confirm_new_project',
      description: 'Confirm if the user is starting a completely new project with no existing knowledge.',
      parameters: {
        type: 'object',
        properties: {
          isNewProject: { type: 'boolean', description: 'True if starting from scratch.' },
          hasExistingKnowledge: { type: 'boolean', description: 'True if user already has any docs/notes/files.' },
          knowledgeDescription: { type: 'string', description: 'Optional free-text description of existing knowledge.' }
        },
        required: ['isNewProject', 'hasExistingKnowledge']
      }
    },
    {
      name: 'process_uploaded_file',
      description: 'Extract a knowledge file template from a single uploaded raw text/markdown file.',
      parameters: {
        type: 'object',
        properties: {
          filename: { type: 'string' },
          suggestedTitle: { type: 'string' },
          suggestedCategory: { type: 'string' },
          suggestedDescription: { type: 'string' },
          keyTopics: { type: 'array', items: { type: 'string' } }
        },
        required: ['filename', 'suggestedTitle', 'suggestedCategory']
      }
    },
    {
      name: 'finalize_template_list',
      description: 'Confirm the final list of templates the user wants to proceed with.',
      parameters: {
        type: 'object',
        properties: {
          confirmedTemplates: { type: 'array', items: { type: 'string' } },
          readyToProceed: { type: 'boolean' }
        },
        required: ['confirmedTemplates', 'readyToProceed']
      }
    }
  ];

  // Wrapper to call Gemini generateContent with tools (function declarations)
  static async generateContentWithFunctions(
    contents: Array<{ role: string; parts: any[] }>,
    temperature = 0.2
  ): Promise<{ text?: string; functionCall?: GeminiFunctionCall; parts?: GeminiPart[] }>
  {
    const apiKey = this.getApiKey();
    const body = {
      contents,
      tools: [ { functionDeclarations: this.FUNCTION_DECLARATIONS } ],
      generationConfig: { temperature }
    };

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${this.MODEL}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      }
    );
    if (!res.ok) throw new Error(`Gemini API error: ${res.status} ${res.statusText}`);
    const data = await res.json();

    const parts: GeminiPart[] | undefined = data?.candidates?.[0]?.content?.parts;
    const text = data?.candidates?.[0]?.content?.parts?.find((p: any) => p.text)?.text;
    const fnCall = data?.candidates?.[0]?.content?.parts?.find((p: any) => p.functionCall)?.functionCall;

    return {
      text,
      functionCall: fnCall ? { name: fnCall.name, args: fnCall.args } : undefined,
      parts
    };
  }

  // Extract a template from a single raw file based on filename+content
  static async extractTemplateFromFile(
    filename: string,
    content: string,
    projectContext: { name?: string; missionStatement?: string; goals?: string[] }
  ): Promise<BootstrapKnowledgeFile> {
    const system = `You are an expert knowledge architect. From the provided raw file, propose a knowledge file template (metadata only). Do not return full content.`;
    const user = `Project Name: ${projectContext.name || ''}
Mission: ${projectContext.missionStatement || ''}
Goals: ${(projectContext.goals || []).join(', ')}

Filename: ${filename}
Raw Content (truncated if very long):\n${content.slice(0, 12000)}`;

    const { functionCall, text } = await this.generateContentWithFunctions([
      { role: 'user', parts: [ { text: `${system}\n\n${user}` } ] }
    ]);

    // If model returned a function call, prefer it. Otherwise, fall back to parsing text.
    let suggestedTitle = filename.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' ').trim();
    let suggestedCategory = 'other';
    let suggestedDescription = 'Derived from uploaded file.';

    if (functionCall && functionCall.name === 'process_uploaded_file') {
      suggestedTitle = functionCall.args?.suggestedTitle || suggestedTitle;
      suggestedCategory = functionCall.args?.suggestedCategory || suggestedCategory;
      suggestedDescription = functionCall.args?.suggestedDescription || suggestedDescription;
    } else if (text) {
      // Heuristic fallback: try to extract a title line
      const firstLine = text.split('\n')[0]?.trim();
      if (firstLine) suggestedTitle = firstLine.slice(0, 80);
    }

    const template: BootstrapKnowledgeFile = {
      slug: this.slugify(suggestedTitle),
      title: suggestedTitle,
      category: suggestedCategory,
      description: suggestedDescription,
      frontmatter: {},
      sections: [],
      chatHistory: [],
      currentContent: ''
    };
    return template;
  }

  // Refine raw content into structured markdown following our Step 4 guidelines
  static async refineRawContentToMarkdown(
    rawContent: string,
    template: BootstrapKnowledgeFile,
    projectContext: { name?: string; missionStatement?: string; goals?: string[] }
  ): Promise<string> {
    const systemPrompt = `You are an expert knowledge architect. Refine the provided raw notes into comprehensive markdown content.

IMPORTANT REQUIREMENTS:
- Output ONLY raw markdown (no code fences)
- Use H2 (##) for 4–6 main sections, H3 (###) for subsections as needed
- Each section 200–400 words
- Start with a short intro, end with summary/next steps
- Target length 800–1500 words
`;

    const userPrompt = `Project: ${projectContext.name || ''}
Mission: ${projectContext.missionStatement || ''}
Goals: ${(projectContext.goals || []).join(', ')}

Knowledge File:
- Title: ${template.title}
- Category: ${template.category}
- Description: ${template.description}

Raw Content to Refine:
${rawContent.slice(0, 20000)}
`;

    const apiKey = this.getApiKey();
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${this.MODEL}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [ { role: 'user', parts: [ { text: `${systemPrompt}\n\n${userPrompt}` } ] } ],
          generationConfig: { temperature: 0.25, maxOutputTokens: 8192 }
        })
      }
    );

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`Gemini API error: ${res.status} ${res.statusText} - ${errorText}`);
    }

    const data = await res.json();

    // Check for finish reason and potential blocking
    const candidate = data?.candidates?.[0];
    if (!candidate) {
      console.error('Gemini API response:', JSON.stringify(data, null, 2));
      throw new Error('Gemini API returned no candidates. Response: ' + JSON.stringify(data));
    }

    const finishReason = candidate?.finishReason;
    if (finishReason && finishReason !== 'STOP') {
      const safetyRatings = candidate?.safetyRatings || [];
      const blockingReasons = safetyRatings
        .filter((r: any) => r.blocked)
        .map((r: any) => `${r.category}: ${r.probability}`)
        .join(', ');

      if (blockingReasons) {
        throw new Error(`Content was blocked by safety filters: ${blockingReasons}`);
      }

      throw new Error(`Gemini API finished with reason: ${finishReason}. This may indicate content filtering or length issues.`);
    }

    // Try to extract text from all parts
    const parts = candidate?.content?.parts || [];
    let content = '';

    for (const part of parts) {
      if (part.text) {
        content += part.text;
      }
    }

    content = content.trim();

    // If still empty, check if there's text elsewhere in the response
    if (!content) {
      // Try alternate paths in the response structure
      const alternateText = data?.candidates?.[0]?.content?.parts?.find((p: any) => p.text)?.text;
      if (alternateText) {
        content = alternateText.trim();
      }
    }

    if (!content || content.length === 0) {
      console.error('Gemini API response structure:', JSON.stringify(data, null, 2));
      console.error('Raw content length:', rawContent.length);
      console.error('Template:', template);

      // Fallback: return a basic structure based on the template
      console.warn('Returning fallback content due to empty Gemini response');
      return `# ${template.title}\n\n${template.description}\n\n## Overview\n\nThis knowledge file was created from an uploaded document. The content refinement is pending.\n\n## Details\n\n[Content will be added during refinement]`;
    }

    return content;
  }

  private static slugify(input: string): string {
    return input.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 80);
  }
}



