import type { AIAgentConfig } from '../types/qna-bootstrap';
import { StreamingAIService } from './StreamingAIService';
import { supabase } from './supabase';

export class AISpecialistGenerationService {
  /**
   * Generate system prompt for an AI specialist
   */
  static async generateSystemPrompt(
    specialist: AIAgentConfig,
    projectContext: any,
    knowledgeFileSummaries: string[],
    onChunk: (chunk: string) => void,
    onComplete: (prompt: string) => void,
    onError: (error: Error) => void
  ): Promise<void> {
    const prompt = `Generate a comprehensive system prompt for this AI specialist.

Specialist Role: ${specialist.role}
Specialist Name: ${specialist.name}
Description: ${specialist.description}
Capabilities: ${specialist.capabilities?.join(', ') || 'General assistance'}

Project Context:
- Name: ${projectContext.projectName}
- Mission: ${projectContext.projectMission}
- Knowledge Files: ${knowledgeFileSummaries.join(', ')}

Create a detailed system prompt that:
1. Defines the specialist's role and expertise
2. Specifies how they should interact with users
3. Includes project-specific context
4. Sets appropriate boundaries and capabilities
5. Encourages helpful, professional responses

Return ONLY the system prompt text, no meta-commentary.`;

    await StreamingAIService.streamText(
      prompt,
      onChunk,
      onComplete,
      onError,
      'gemini-2.5-flash',
      0.7,
      6000 // 6K tokens for system prompt
    );
  }

  /**
   * Generate usage guidelines for an AI specialist
   */
  static async generateUsageGuidelines(
    specialist: AIAgentConfig,
    projectContext: any,
    knowledgeFileSummaries: string[],
    onChunk: (chunk: string) => void,
    onComplete: (guidelines: string) => void,
    onError: (error: Error) => void
  ): Promise<void> {
    const prompt = `Generate comprehensive usage guidelines for this AI specialist.

Specialist: ${specialist.name} (${specialist.role})
Description: ${specialist.description}
Capabilities: ${specialist.capabilities?.join(', ') || 'General assistance'}

Project: ${projectContext.projectName}
Mission: ${projectContext.projectMission}

Create detailed usage guidelines that explain:
1. When to consult this specialist
2. What types of questions/tasks they excel at
3. How to get the best results from them
4. Example use cases specific to this project
5. Limitations and what NOT to ask them

Format as markdown with clear sections.

Return ONLY the usage guidelines, no meta-commentary.`;

    await StreamingAIService.streamText(
      prompt,
      onChunk,
      onComplete,
      onError,
      'gemini-2.5-flash',
      0.7,
      12000 // 12K tokens for usage guidelines
    );
  }

  /**
   * Save AI specialist to database
   */
  static async saveSpecialist(
    projectId: string,
    userId: string,
    specialist: AIAgentConfig,
    systemPrompt: string,
    usageGuidelines: string
  ): Promise<void> {
    const { error } = await supabase
      .from('ai_specialists')
      .insert({
        project_id: projectId,
        name: specialist.name,
        description: specialist.description,
        provider: specialist.provider || 'gemini',
        model: specialist.model || 'gemini-2.5-flash',
        system_prompt: systemPrompt,
        usage_guidelines: usageGuidelines,
        capabilities: specialist.capabilities || [],
        is_active: true,
        is_default: false,
        created_by: userId
      });

    if (error) {
      throw new Error(`Failed to save specialist: ${error.message}`);
    }
  }
}




