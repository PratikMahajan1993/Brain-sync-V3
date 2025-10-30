import type {
    AgentWithPrompt,
    BasicAgentInfo,
    BootstrapAIAgent,
    BootstrapKnowledgeFile,
    InitialAnalysis,
    ProjectBasicInfo,
    ProjectContext,
    ProjectSettingsSuggestions
} from '../types/bootstrap';
import { BootstrapSessionService } from './BootstrapSessionService';
import { GeminiClient } from './GeminiClient';

export class GeminiBootstrapClient {
  private static readonly MODEL = 'gemini-2.5-pro';

  /**
   * Clean Gemini response by removing markdown formatting and conversational text
   */
  private static cleanJsonResponse(response: string): string {
    // Remove markdown code blocks
    let cleaned = response.replace(/```json\s*/g, '').replace(/```\s*/g, '');

    // Remove any leading/trailing whitespace
    cleaned = cleaned.trim();

    // If it still starts with ```, remove it
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.substring(3);
    }

    // If it still ends with ```, remove it
    if (cleaned.endsWith('```')) {
      cleaned = cleaned.substring(0, cleaned.length - 3);
    }

    // Remove conversational prefixes like "Of course.", "Here's", "Sure!", etc.
    cleaned = cleaned.replace(/^(Of course\.|Here's|Sure!|Absolutely\.|Certainly\.|I'll|Let me|I can|Here are|Here is)\s*/i, '');

    // Find the first opening brace { and last closing brace }
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');

    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      cleaned = cleaned.substring(firstBrace, lastBrace + 1);
    }

    // Additional cleaning for common JSON issues
    // Fix unescaped quotes in strings (basic approach)
    cleaned = cleaned.replace(/([^\\])\\([^"\\\/bfnrt])/g, '$1\\\\$2');

    // Fix trailing commas before closing brackets/braces
    cleaned = cleaned.replace(/,(\s*[}\]])/g, '$1');

    return cleaned.trim();
  }

  /**
   * Retry wrapper with exponential backoff
   */
  private static async withRetry<T>(
    fn: () => Promise<T>,
    maxRetries = 3,
    baseDelay = 1000,
    sessionId?: string,
    step?: number
  ): Promise<T> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error as Error;
        console.error(`Attempt ${attempt} failed:`, error);

        // Log error to database if sessionId and step provided
        if (sessionId && step) {
          await BootstrapSessionService.logError(
            sessionId,
            step,
            lastError,
            { attempt, maxRetries }
          );
        }

        // Exponential backoff
        if (attempt < maxRetries) {
          const delay = Math.pow(2, attempt) * baseDelay;
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    // All retries failed
    console.error('All retries failed, using fallback');
    if (sessionId && step) {
      await BootstrapSessionService.logError(
        sessionId,
        step,
        new Error('Max retries exceeded, using fallback'),
        { originalError: lastError }
      );
    }

    throw lastError;
  }

  /**
   * Step 1: Analyze initial prompt
   */
  static async analyzeInitialPrompt(prompt: string, sessionId: string): Promise<InitialAnalysis> {
    const systemPrompt = `You are an expert project strategist. Analyze the following project idea and extract key information to help structure a comprehensive project setup.

CRITICAL: You must respond with ONLY raw JSON text. Do NOT wrap it in markdown code blocks, do NOT add any explanatory text, and do NOT use any markdown formatting.

Return ONLY this JSON structure:
{
  "projectType": "string",
  "domain": "string",
  "complexity": "low|medium|high",
  "suggestedProjectName": "string",
  "keyObjectives": ["string1", "string2"],
  "identifiedConstraints": ["string1", "string2"],
  "recommendedKnowledgeAreas": ["string1", "string2"],
  "summary": "string"
}

Start your response immediately with the opening brace { and end with the closing brace }. No other text.`;
    const userPrompt = `User's project idea: "${prompt}"`;

    try {
      const response = await GeminiClient.generateJson(
        `${systemPrompt}\n\n${userPrompt}`,
        4000
      );

      // Parse the JSON response
      let analysis: InitialAnalysis;
      try {
        const cleanedResponse = this.cleanJsonResponse(response);
        analysis = JSON.parse(cleanedResponse) as InitialAnalysis;
      } catch (parseError) {
        console.error('Failed to parse Gemini response as JSON:', response);
        throw new Error(`Gemini returned invalid JSON. Response: ${response.substring(0, 200)}...`);
      }

      // Log interaction
      await BootstrapSessionService.logGeminiInteraction(sessionId, {
        step: 1,
        timestamp: new Date().toISOString(),
        prompt: `${systemPrompt}\n\n${userPrompt}`,
        response: JSON.stringify(analysis),
        model: this.MODEL
      });

      return analysis;
    } catch (error) {
      console.error('GeminiBootstrapClient.analyzeInitialPrompt error:', error);
      throw error;
    }
  }

  /**
   * Step 2: Generate project settings
   */
  static async generateProjectSettings(analysis: InitialAnalysis, sessionId: string): Promise<ProjectSettingsSuggestions> {
    const systemPrompt = `You are an expert project manager. Based on the project analysis, generate comprehensive project settings including a clear mission statement and SMART goals.

CRITICAL: You must respond with ONLY raw JSON text. Do NOT wrap it in markdown code blocks, do NOT add any explanatory text, and do NOT use any markdown formatting.

Return ONLY this JSON structure:
{
  "suggestedName": "string",
  "suggestedDescription": "string",
  "missionStatement": "string",
  "highLevelGoals": ["string1", "string2", "string3"]
}

Start your response immediately with the opening brace { and end with the closing brace }. No other text.`;
    const userPrompt = `Project Analysis:
${JSON.stringify(analysis, null, 2)}

Generate project settings that align with this analysis.`;

    try {
      const response = await GeminiClient.generateJson(
        `${systemPrompt}\n\n${userPrompt}`,
        2000
      );

      let suggestions: ProjectSettingsSuggestions;
      try {
        const cleanedResponse = this.cleanJsonResponse(response);
        suggestions = JSON.parse(cleanedResponse) as ProjectSettingsSuggestions;
      } catch (parseError) {
        console.error('Failed to parse Gemini response as JSON:', response);
        throw new Error(`Gemini returned invalid JSON. Response: ${response.substring(0, 200)}...`);
      }

      // Log interaction
      await BootstrapSessionService.logGeminiInteraction(sessionId, {
        step: 2,
        timestamp: new Date().toISOString(),
        prompt: `${systemPrompt}\n\n${userPrompt}`,
        response: JSON.stringify(suggestions),
        model: this.MODEL
      });

      return suggestions;
    } catch (error) {
      console.error('GeminiBootstrapClient.generateProjectSettings error:', error);
      throw error;
    }
  }

  /**
   * Step 3: Generate knowledge file templates (metadata only)
   * @param existingFiles - Optional existing knowledge files to avoid duplicates and suggest complementary templates
   */
  static async generateKnowledgeFileTemplates(
    projectData: {
      name: string;
      description: string;
      missionStatement: string;
      goals: string[];
      initialPrompt: string;
      recommendedAreas: string[];
    },
    sessionId: string,
    existingFiles?: BootstrapKnowledgeFile[]
  ): Promise<BootstrapKnowledgeFile[]> {

    const existingFilesContext = existingFiles && existingFiles.length > 0
      ? `\n\nEXISTING KNOWLEDGE FILES (avoid suggesting duplicates):
${existingFiles.map(f => `- ${f.title} (${f.category}): ${f.description}`).join('\n')}

IMPORTANT: Do NOT suggest templates that are similar to or duplicate the existing files listed above. Instead, suggest complementary templates that fill knowledge gaps or add value to the project structure.`
      : '';

    const systemPrompt = `You are an expert knowledge architect. Generate 3-5 knowledge file templates for this project. Return ONLY the file metadata (title, slug, category, description) - NO content sections.${existingFilesContext}

CRITICAL: You must respond with ONLY raw JSON text. Do NOT wrap it in markdown code blocks, do NOT add any explanatory text, and do NOT use any markdown formatting.

Return ONLY this JSON structure:
{
  "knowledgeFiles": [
    {
      "slug": "string",
      "title": "string",
      "category": "string",
      "description": "string",
      "frontmatter": {},
      "sections": []
    }
  ]
}

Start your response immediately with the opening brace { and end with the closing brace }. No other text.`;
    const userPrompt = `Project Details:
- Name: ${projectData.name}
- Description: ${projectData.description}
- Mission: ${projectData.missionStatement}
- Goals: ${(projectData.goals || []).join(', ')}
- Initial Idea: ${projectData.initialPrompt}
- Recommended Areas: ${projectData.recommendedAreas.join(', ')}

Generate knowledge file templates that will help structure and guide this project.${existingFilesContext ? ' Consider the existing knowledge files and suggest complementary templates.' : ''}`;

    try {
      const response = await GeminiClient.generateJson(
        `${systemPrompt}\n\n${userPrompt}`,
        8000  // Increased token limit for knowledge file templates generation
      );

      const cleanedResponse = this.cleanJsonResponse(response);
      const result = JSON.parse(cleanedResponse) as { knowledgeFiles: BootstrapKnowledgeFile[] };

      // Initialize files with empty content and chat history
      const knowledgeFiles = result.knowledgeFiles.map(file => ({
        ...file,
        chatHistory: [],
        currentContent: '', // Will be generated in step 4
        sections: [] // Will be generated in step 4
      }));

      // Log interaction
      await BootstrapSessionService.logGeminiInteraction(sessionId, {
        step: 3,
        timestamp: new Date().toISOString(),
        prompt: `${systemPrompt}\n\n${userPrompt}`,
        response: JSON.stringify(result),
        model: this.MODEL
      });

      return knowledgeFiles;
    } catch (error) {
      console.error('GeminiBootstrapClient.generateKnowledgeFileTemplates error:', error);
      throw error;
    }
  }

  /**
   * Step 4: Generate content for a single knowledge file
   * Enhanced to generate well-structured content optimized for semantic chunking
   */
  static async generateKnowledgeFileContent(
    fileTemplate: BootstrapKnowledgeFile,
    projectData: {
      name: string;
      description: string;
      missionStatement: string;
      goals: string[];
    },
    sessionId: string
  ): Promise<BootstrapKnowledgeFile> {

    const systemPrompt = `You are an expert knowledge architect. Generate comprehensive markdown content for this knowledge file.

IMPORTANT FORMATTING REQUIREMENTS:
- Respond with ONLY raw markdown content (no code blocks, no explanatory text)
- Use clear H2 headings (##) for 4-6 main sections
- Use H3 headings (###) for subsections where appropriate
- Each section should be 200-400 words for optimal chunking
- Include actionable insights and practical information
- Use bullet points and numbered lists where appropriate
- Make each section self-contained and meaningful on its own

CONTENT STRUCTURE:
1. Start with a brief introduction paragraph (100-150 words)
2. Create 4-6 main sections with clear H2 headings
3. Each section should have 2-4 paragraphs or equivalent content
4. End with a summary or next steps section

TARGET LENGTH: 800-1500 words total

The content will be automatically broken into semantic chunks for AI retrieval, so clear section boundaries and self-contained topics are essential.`;

    const userPrompt = `Project: ${projectData.name}
Description: ${projectData.description}
Mission: ${projectData.missionStatement}
Goals: ${(projectData.goals || []).join(', ')}

Generate comprehensive markdown content for this knowledge file:
Title: ${fileTemplate.title}
Category: ${fileTemplate.category}
Description: ${fileTemplate.description}

Create detailed sections with actionable content that will help guide this project.`;

    try {
      const response = await GeminiClient.generateContent(
        `${systemPrompt}\n\n${userPrompt}`,
        10000  // Increased token limit to 10,000 for comprehensive content generation
      );

      console.log('Raw Gemini response for content:', response);
      console.log('Response length:', response.length);

      // Update the file with the new content
      const updatedFile = {
        ...fileTemplate,
        currentContent: response
      };

      // Log interaction
      await BootstrapSessionService.logGeminiInteraction(sessionId, {
        step: 4,
        timestamp: new Date().toISOString(),
        prompt: `${systemPrompt}\n\n${userPrompt}`,
        response: response,
        model: this.MODEL
      });

      return updatedFile;
    } catch (error) {
      console.error('GeminiBootstrapClient.generateKnowledgeFileContent error:', error);
      throw error;
    }
  }

  /**
   * Step 3a: Refine knowledge file content
   */
  static async refineKnowledgeFileContent(
    file: BootstrapKnowledgeFile,
    userMessage: string,
    section: string | null,
    projectData: {
      name: string;
      missionStatement: string;
    },
    sessionId: string
  ): Promise<string> {
    const systemPrompt = `You are refining a knowledge file for this project. Return ONLY the updated content as markdown.`;
    const userPrompt = `Project: ${projectData.name}
Mission: ${projectData.missionStatement}

Current file: ${file.title}
Current content:
${file.currentContent}

User request: "${userMessage}"
${section ? `Target section: ${section}` : 'Update entire file'}

Return ONLY the updated content as markdown.`;

    try {
      const response = await GeminiClient.generateJson(
        `${systemPrompt}\n\n${userPrompt}`,
        8000  // Increased token limit for content refinement
      );
      const refinedContent = response;

      // Log interaction
      await BootstrapSessionService.logGeminiInteraction(sessionId, {
        step: 3,
        timestamp: new Date().toISOString(),
        prompt: `${systemPrompt}\n\n${userPrompt}`,
        response: refinedContent,
        model: this.MODEL
      });

      return refinedContent;
    } catch (error) {
      console.error('GeminiBootstrapClient.refineKnowledgeFileContent error:', error);
      throw error;
    }
  }

  /**
   * Step 3b: Regenerate full knowledge file
   */
  static async regenerateKnowledgeFile(
    file: BootstrapKnowledgeFile,
    projectData: {
      name: string;
      description: string;
      missionStatement: string;
      goals: string[];
    },
    sessionId: string
  ): Promise<BootstrapKnowledgeFile> {

    const systemPrompt = `You are regenerating a knowledge file for this project. Create comprehensive, well-structured content.

CRITICAL: You must respond with ONLY raw JSON text. Do NOT wrap it in markdown code blocks, do NOT add any explanatory text, and do NOT use any markdown formatting.

Return ONLY this JSON structure:
{
  "slug": "string",
  "title": "string",
  "category": "string",
  "description": "string",
  "frontmatter": {},
  "sections": [
    {
      "heading": "string",
      "content": "string"
    }
  ]
}

Start your response immediately with the opening brace { and end with the closing brace }. No other text.`;
    const userPrompt = `Project: ${projectData.name}
Description: ${projectData.description}
Mission: ${projectData.missionStatement}
Goals: ${(projectData.goals || []).join(', ')}

Regenerate this knowledge file: ${file.title}
Category: ${file.category}
Description: ${file.description}

Create fresh, comprehensive content for this file.`;

    try {
      const response = await GeminiClient.generateJson(
        `${systemPrompt}\n\n${userPrompt}`,
        3000
      );
      const cleanedResponse = this.cleanJsonResponse(response);
      const regeneratedFile = JSON.parse(cleanedResponse) as BootstrapKnowledgeFile;

      // Preserve chat history and update current content
      const updatedFile = {
        ...regeneratedFile,
        chatHistory: file.chatHistory,
        currentContent: regeneratedFile.sections.map(section => `${section.heading}\n\n${section.content}`).join('\n\n')
      };

      // Log interaction
      await BootstrapSessionService.logGeminiInteraction(sessionId, {
        step: 3,
        timestamp: new Date().toISOString(),
        prompt: `${systemPrompt}\n\n${userPrompt}`,
        response: JSON.stringify(regeneratedFile),
        model: this.MODEL
      });

      return updatedFile;
    } catch (error) {
      console.error('GeminiBootstrapClient.regenerateKnowledgeFile error:', error);
      throw error;
    }
  }

  /**
   * Step 5: Generate AI agents
   */
  static async generateAIAgents(projectData: {
    name: string;
    missionStatement: string;
    domain: string;
    complexity: string;
    knowledgeFiles: Array<{ title: string; description?: string }>;
  }, sessionId: string): Promise<BootstrapAIAgent[]> {

    const systemPrompt = `You are an expert AI agent architect. Suggest 3-5 custom AI agents with specific roles for this project. Each agent should have a clear specialization and detailed system prompt.

CRITICAL: You must respond with ONLY raw JSON text. Do NOT wrap it in markdown code blocks, do NOT add any explanatory text, and do NOT use any markdown formatting.

Return ONLY this JSON structure:
{
  "agents": [
    {
      "name": "string",
      "description": "string",
      "provider": "gemini",
      "model": "gemini-2.5-flash",
      "system_prompt": "string",
      "capabilities": ["string1", "string2"],
      "avatar_url": "string"
    }
  ]
}

Start your response immediately with the opening brace { and end with the closing brace }. No other text.`;
    const userPrompt = `Project: ${projectData.name}
Mission: ${projectData.missionStatement}
Domain: ${projectData.domain}
Complexity: ${projectData.complexity}
Knowledge Files: ${projectData.knowledgeFiles.map(f => `${f.title}: ${f.description || 'No description available'}`).join(', ')}

Suggest specialized AI agents that would be valuable for this project.`;

    try {
      const response = await GeminiClient.generateJson(
        `${systemPrompt}\n\n${userPrompt}`,
        3000
      );
      const cleanedResponse = this.cleanJsonResponse(response);
      const result = JSON.parse(cleanedResponse) as { agents: BootstrapAIAgent[] };

      // Log interaction
      await BootstrapSessionService.logGeminiInteraction(sessionId, {
        step: 5,
        timestamp: new Date().toISOString(),
        prompt: `${systemPrompt}\n\n${userPrompt}`,
        response: JSON.stringify(result),
        model: this.MODEL
      });

      return result.agents;
    } catch (error) {
      console.error('GeminiBootstrapClient.generateAIAgents error:', error);
      throw error;
    }
  }

  // Split AI Agent Generation Methods (Steps 5a, 5b, 5c)

  /**
   * Step 5a: Generate basic agent roster (names, descriptions, capabilities)
   */
  static async generateAIAgentRoster(
    projectData: ProjectBasicInfo,
    knowledgeFiles: { title: string; description: string }[],
    sessionId: string
  ): Promise<BasicAgentInfo[]> {
    const systemPrompt = `You are an expert AI agent architect. Suggest 3-5 custom AI agents with specific roles for this project. Each agent should have a clear specialization.

CRITICAL: You must respond with ONLY raw JSON text. Do NOT wrap it in markdown code blocks, do NOT add any explanatory text, and do NOT use any markdown formatting.

Return ONLY this JSON structure:
{
  "agents": [
    {
      "id": "unique-id",
      "name": "string",
      "description": "string",
      "capabilities": ["capability1", "capability2"],
      "priority": 1-5
    }
  ]
}

Start your response immediately with the opening brace { and end with the closing brace }. No other text.`;

    const userPrompt = `Project: ${projectData.name}
Mission: ${projectData.missionStatement}
Domain: ${projectData.domain}
Complexity: ${projectData.complexity}
Goals: ${(projectData.goals || []).join(', ')}

Knowledge Files:
${knowledgeFiles.map(f => `- ${f.title}: ${f.description}`).join('\n')}

Generate 3-5 specialized AI agents for this project.`;

    return this.withRetry(async () => {
      const response = await GeminiClient.generateJson(
        `${systemPrompt}\n\n${userPrompt}`,
        8000
      );

      let result: { agents: BasicAgentInfo[] };
      let cleanedResponse: string = '';
      try {
        cleanedResponse = this.cleanJsonResponse(response);
        result = JSON.parse(cleanedResponse);
      } catch (parseError) {
        console.error('Failed to parse Gemini response as JSON:', response);
        console.error('Cleaned response:', cleanedResponse);
        throw new Error(`Gemini returned invalid JSON. Response: ${response.substring(0, 500)}...`);
      }

      // Log interaction
      await BootstrapSessionService.logGeminiInteraction(sessionId, {
        step: 5,
        timestamp: new Date().toISOString(),
        prompt: `${systemPrompt}\n\n${userPrompt}`,
        response: JSON.stringify(result),
        model: this.MODEL
      });

      return result.agents;
    }, 3, 1000, sessionId, 5);
  }

  /**
   * Step 5b: Generate system prompt for a specific agent
   */
  static async generateAgentSystemPrompt(
    agent: BasicAgentInfo,
    projectContext: ProjectContext,
    sessionId: string
  ): Promise<string> {
    const systemPrompt = `You are an expert AI prompt engineer. Create a detailed system prompt for an AI agent with specific capabilities.

CRITICAL: You must respond with ONLY the system prompt text. Do NOT wrap it in markdown code blocks, do NOT add any explanatory text, and do NOT use any markdown formatting.

The system prompt should:
- Define the agent's role clearly
- Specify its capabilities and limitations
- Include context about the project
- Provide clear instructions for behavior
- Be 200-400 words long

Start your response immediately with the system prompt text. No other text.`;

    const userPrompt = `Agent: ${agent.name}
Description: ${agent.description}
Capabilities: ${agent.capabilities.join(', ')}

Project Context:
- Name: ${projectContext.projectInfo.name}
- Mission: ${projectContext.projectInfo.missionStatement}
- Domain: ${projectContext.projectInfo.domain}
- Goals: ${projectContext.projectInfo.goals.join(', ')}

Available Knowledge Files:
${projectContext.knowledgeFiles.map(f => `- ${f.title}: ${f.description}`).join('\n')}

Create a comprehensive system prompt for this agent.`;

    return this.withRetry(async () => {
      const response = await GeminiClient.generateContent(
        `${systemPrompt}\n\n${userPrompt}`,
        3000
      );

      // Log interaction
      await BootstrapSessionService.logGeminiInteraction(sessionId, {
        step: 5,
        timestamp: new Date().toISOString(),
        prompt: `${systemPrompt}\n\n${userPrompt}`,
        response: response,
        model: this.MODEL
      });

      return response.trim();
    }, 3, 1000, sessionId, 5);
  }

  /**
   * Step 5c: Generate usage guidelines for a specific agent
   */
  static async generateAgentUsageGuidelines(
    agent: AgentWithPrompt,
    projectContext: ProjectContext,
    sessionId: string
  ): Promise<string> {
    const systemPrompt = `You are an expert AI agent documentation writer. Create comprehensive usage guidelines for an AI agent.

CRITICAL: You must respond with ONLY markdown-formatted usage guidelines. Do NOT wrap it in code blocks, do NOT add explanatory text before or after.

The guidelines should include:
- When to use this agent
- Capabilities overview
- Example conversations
- Best practices
- Limitations
- Recommended knowledge files

Format as proper markdown with headers, lists, and examples.

Start your response immediately with the markdown content. No other text.`;

    const userPrompt = `Agent: ${agent.name}
Description: ${agent.description}
Capabilities: ${agent.capabilities.join(', ')}
System Prompt: ${agent.system_prompt}

Project Context:
- Name: ${projectContext.projectInfo.name}
- Mission: ${projectContext.projectInfo.missionStatement}
- Domain: ${projectContext.projectInfo.domain}
- Goals: ${projectContext.projectInfo.goals.join(', ')}

Available Knowledge Files:
${projectContext.knowledgeFiles.map(f => `- ${f.title}: ${f.description}`).join('\n')}

Create comprehensive usage guidelines for this agent.`;

    return this.withRetry(async () => {
      const response = await GeminiClient.generateContent(
        `${systemPrompt}\n\n${userPrompt}`,
        4000
      );

      // Log interaction
      await BootstrapSessionService.logGeminiInteraction(sessionId, {
        step: 5,
        timestamp: new Date().toISOString(),
        prompt: `${systemPrompt}\n\n${userPrompt}`,
        response: response,
        model: this.MODEL
      });

      return response.trim();
    }, 3, 1000, sessionId, 5);
  }
}
