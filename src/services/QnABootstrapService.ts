import { supabase } from '../services/supabase';
import { CapturedData, Message, ProjectBlueprint, QnASession, SessionUpdate } from '../types/qna-bootstrap';
import { StreamingAIService } from './StreamingAIService';

export class QnABootstrapService {
  // Expose supabase for direct use in components
  static supabase = supabase;

  /**
   * Create a new Q&A bootstrap session
   */
  static async createSession(userId: string, initialPrompt: string): Promise<QnASession> {
    const sessionData = {
      user_id: userId,
      status: 'qna',
      current_phase: 'qna',
      conversation_state: 'greeting',
      conversation_history: [],
      captured_data: {
        projectName: '',
        projectDescription: '',
        coreFeatures: [],
        targetAudience: '',
        technicalRequirements: [],
        timeline: '',
        budget: '',
        successMetrics: []
      },
      project_blueprint: null,
      current_file_index: 0,
      files_generated: 0,
      total_files: 0,
      project_id: null,
      session_timeout_at: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes
      last_activity_at: new Date()
    };

    const { data, error } = await supabase
      .from('qna_bootstrap_sessions')
      .insert(sessionData)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create session: ${error.message}`);
    }

    return this.parseSession(data);
  }

  /**
   * Get a session by ID
   */
  static async getSession(sessionId: string): Promise<QnASession | null> {
    const { data, error } = await supabase
      .from('qna_bootstrap_sessions')
      .select('*')
      .eq('id', sessionId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null; // Session not found
      }
      throw new Error(`Failed to get session: ${error.message}`);
    }

    return this.parseSession(data);
  }

  /**
   * Update a session
   */
  static async updateSession(sessionId: string, updates: SessionUpdate): Promise<void> {
    const { error } = await supabase
      .from('qna_bootstrap_sessions')
      .update({
        ...updates,
        last_activity_at: new Date()
      })
      .eq('id', sessionId);

    if (error) {
      throw new Error(`Failed to update session: ${error.message}`);
    }
  }

  /**
   * Delete a session
   */
  static async deleteSession(sessionId: string): Promise<void> {
    const { error } = await supabase
      .from('qna_bootstrap_sessions')
      .delete()
      .eq('id', sessionId);

    if (error) {
      throw new Error(`Failed to delete session: ${error.message}`);
    }
  }

  /**
   * Add a message to the conversation
   */
  static async addMessage(sessionId: string, message: Message): Promise<void> {
    const session = await this.getSession(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    const updatedHistory = [...session.conversation_history, message];

    await this.updateSession(sessionId, {
      conversation_history: updatedHistory
    });
  }

  /**
   * Update captured data
   */
  static async updateCapturedData(sessionId: string, data: Partial<CapturedData>): Promise<void> {
    const session = await this.getSession(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    const updatedData = { ...session.captured_data, ...data };

    await this.updateSession(sessionId, {
      captured_data: updatedData
    });
  }

  /**
   * Validate if we have enough data for blueprint generation
   */
  static async validateBlueprintReadiness(
    capturedData: CapturedData
  ): Promise<{
    isReady: boolean;
    missingCritical: string[];
    suggestions: {
      knowledgeFiles: string[];
      aiSpecialists: string[];
    };
    warnings: string[];
  }> {
    const missingCritical: string[] = [];
    const warnings: string[] = [];

    // Check essential fields
    if (!capturedData.projectName || capturedData.projectName.trim().length < 3) {
      missingCritical.push('Project name');
    }

    if (!capturedData.projectDescription || capturedData.projectDescription.trim().length < 20) {
      missingCritical.push('Project description');
    }

    if (capturedData.coreFeatures.length < 2) {
      missingCritical.push('Core features (at least 2)');
    }

    if (!capturedData.targetAudience || capturedData.targetAudience.trim().length < 10) {
      missingCritical.push('Target audience');
    }

    // Check optional but helpful fields
    if (capturedData.technicalRequirements.length === 0) {
      warnings.push('Technical requirements would help create better AI specialists');
    }

    if (!capturedData.timeline || capturedData.timeline.trim().length < 3) {
      warnings.push('Timeline information would help with project planning');
    }

    // Generate suggestions based on captured data
    const suggestions = {
      knowledgeFiles: this.generateKnowledgeFileSuggestions(capturedData),
      aiSpecialists: this.generateAISpecialistSuggestions(capturedData)
    };

    const isReady = missingCritical.length === 0;

    return {
      isReady,
      missingCritical,
      suggestions,
      warnings
    };
  }

  /**
   * Generate knowledge file suggestions based on captured data
   */
  private static generateKnowledgeFileSuggestions(capturedData: CapturedData): string[] {
    const suggestions: string[] = [];

    // Always suggest these based on project type
    suggestions.push('Project Overview');
    suggestions.push('Technical Architecture');
    suggestions.push('User Guide');

    // Add specific suggestions based on captured data
    if (capturedData.coreFeatures.some(f => f.toLowerCase().includes('api'))) {
      suggestions.push('API Documentation');
    }

    if (capturedData.coreFeatures.some(f => f.toLowerCase().includes('database'))) {
      suggestions.push('Database Schema');
    }

    if (capturedData.coreFeatures.some(f => f.toLowerCase().includes('ui') || f.toLowerCase().includes('interface'))) {
      suggestions.push('UI/UX Guidelines');
    }

    if (capturedData.coreFeatures.some(f => f.toLowerCase().includes('ai') || f.toLowerCase().includes('machine learning'))) {
      suggestions.push('AI Model Documentation');
    }

    if (capturedData.targetAudience?.toLowerCase().includes('sme') || capturedData.targetAudience?.toLowerCase().includes('business')) {
      suggestions.push('Business Requirements');
      suggestions.push('Implementation Guide');
    }

    return suggestions.slice(0, 5); // Limit to 5 suggestions
  }

  /**
   * Generate AI specialist suggestions based on captured data
   */
  private static generateAISpecialistSuggestions(capturedData: CapturedData): string[] {
    const suggestions: string[] = [];

    // Always suggest these
    suggestions.push('Project Manager');
    suggestions.push('Technical Lead');

    // Add specific suggestions based on captured data
    if (capturedData.coreFeatures.some(f => f.toLowerCase().includes('frontend') || f.toLowerCase().includes('ui'))) {
      suggestions.push('Frontend Developer');
    }

    if (capturedData.coreFeatures.some(f => f.toLowerCase().includes('backend') || f.toLowerCase().includes('api'))) {
      suggestions.push('Backend Developer');
    }

    if (capturedData.coreFeatures.some(f => f.toLowerCase().includes('database'))) {
      suggestions.push('Database Administrator');
    }

    if (capturedData.coreFeatures.some(f => f.toLowerCase().includes('ai') || f.toLowerCase().includes('machine learning'))) {
      suggestions.push('AI/ML Engineer');
    }

    if (capturedData.targetAudience?.toLowerCase().includes('sme') || capturedData.targetAudience?.toLowerCase().includes('business')) {
      suggestions.push('Business Analyst');
    }

    return suggestions.slice(0, 4); // Limit to 4 suggestions
  }

  /**
   * Generate project blueprint from session data
   */
  static async generateBlueprint(
    sessionId: string,
    onProgress: (chunk: string) => void,
    onComplete: (blueprint: ProjectBlueprint) => void,
    onError: (error: Error) => void
  ): Promise<void> {
    try {
      const session = await this.getSession(sessionId);
      if (!session) {
        throw new Error('Session not found');
      }

      const prompt = this.buildBlueprintPrompt(session.conversation_history, session.captured_data);

      await StreamingAIService.streamText(
        prompt,
        onProgress,
        async (fullText) => {
          try {
            const blueprint = this.parseBlueprint(fullText);
            await this.updateSession(sessionId, {
              project_blueprint: blueprint,
              current_phase: 'file_generation'
            });
            onComplete(blueprint);
          } catch (parseError) {
            onError(new Error(`Failed to parse blueprint: ${parseError}`));
          }
        },
        onError,
        12000 // Max tokens for blueprint
      );
    } catch (error) {
      onError(error instanceof Error ? error : new Error('Unknown error'));
    }
  }

  /**
   * Build prompt for blueprint generation
   */
  private static buildBlueprintPrompt(
    conversationHistory: Message[],
    capturedData: CapturedData
  ): string {
    const conversationText = conversationHistory
      .map(msg => `${msg.role}: ${msg.content}`)
      .join('\n');

    return `Based on this comprehensive project information, create a detailed project blueprint.

Captured Data:
- Project Name: ${capturedData.projectName || 'Not specified'}
- Mission/Purpose: ${capturedData.projectDescription || 'Not specified'}
- Core Features: ${capturedData.coreFeatures.join(', ') || 'Not specified'}
- Target Audience: ${capturedData.targetAudience || 'Not specified'}
- Technical Requirements: ${capturedData.technicalRequirements.join(', ') || 'Not specified'}
- Timeline: ${capturedData.timeline || 'Not specified'}
- Budget: ${capturedData.budget || 'Not specified'}
- Success Metrics: ${capturedData.successMetrics.join(', ') || 'Not specified'}

Conversation Context:
${conversationText}

Return ONLY valid JSON with this EXACT structure:
{
  "projectName": "${capturedData.projectName || 'Untitled Project'}",
  "projectMission": "Clear, inspiring mission statement (2-3 sentences) based on the project description",
  "knowledgeFiles": [
    {
      "id": "unique-id-1",
      "title": "Knowledge File Title",
      "description": "What this file covers",
      "category": "technical|business|design|process",
      "content": "",
      "frontmatter": {},
      "status": "pending_generation"
    }
    // MUST include 3-5 knowledge files minimum
  ],
  "aiSpecialists": [
    {
      "role": "Specialist role/title",
      "name": "Specialist name",
      "description": "What they help with",
      "provider": "gemini",
      "model": "gemini-2.5-flash",
      "capabilities": ["capability1", "capability2"]
    }
    // MUST include 2-4 AI specialists minimum
  ],
  "usageGuidelines": "How to use the AI specialists effectively (markdown format)"
}

CRITICAL REQUIREMENTS:
1. Ensure all arrays have items (knowledgeFiles: 3-5 items, aiSpecialists: 2-4 items)
2. All required fields must be present
3. Use the captured data to inform realistic knowledge files and specialists
4. Knowledge files should be relevant to the project type and features
5. AI specialists should match the project's technical needs and target audience
6. Generate unique IDs for all knowledge files
7. Make descriptions specific and actionable

For the Factory Pulse ERP example:
- Knowledge files should cover ERP concepts, SME business processes, AI agent architecture
- AI specialists should include ERP expert, business analyst, technical architect, user experience specialist
- Focus on Indian SME context and multi-agent AI system requirements`;
  }

  /**
   * Parse blueprint from AI response
   */
  private static parseBlueprint(response: string): ProjectBlueprint {
    try {
      // Try to find JSON in the response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      throw new Error('No JSON found in response');
    } catch (error) {
      throw new Error(`Failed to parse blueprint JSON: ${error}`);
    }
  }

  /**
   * Create project and initial setup from blueprint
   */
  static async createProjectFromBlueprint(
    sessionId: string,
    userId: string
  ): Promise<{ projectId: string; fileIds: string[] }> {
    const session = await this.getSession(sessionId);
    if (!session || !session.project_blueprint) {
      throw new Error('Session or blueprint not found');
    }

    const blueprint = session.project_blueprint;

    // 1. Create project
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .insert({
        name: blueprint.projectName,
        description: blueprint.projectMission,
        owner_id: userId
      })
      .select()
      .single();

    if (projectError || !project) {
      throw new Error(`Failed to create project: ${projectError?.message}`);
    }

    // 2. Create project_settings
    await supabase
      .from('project_settings')
      .insert({
        project_id: project.id,
        mission_statement: blueprint.projectMission || '',
        high_level_goals: []
      });

    // 3. Create project_members (owner)
    await supabase
      .from('project_members')
      .insert({
        project_id: project.id,
        user_id: userId,
        role: 'owner',
        status: 'active'
      });

    // 4. Update session with project_id
    await this.updateSession(sessionId, {
      project_id: project.id,
      status: 'generating_files',
      current_phase: 'file_generation'
    });

    return { projectId: project.id, fileIds: [] };
  }

  /**
   * Create knowledge file with status 'pending_chunks'
   */
  static async createKnowledgeFile(
    projectId: string,
    title: string,
    content: string,
    category: string,
    description: string
  ): Promise<string> {
    const { data: file, error } = await supabase
      .from('knowledge_files')
      .insert({
        project_id: projectId,
        title,
        content,
        file_type: 'text/markdown',
        processing_status: 'pending_chunks',
        chunk_count: 0,
        tags: [category],
        summary: description,
        metadata: {
          generatedBy: 'qna-bootstrap',
          generatedAt: new Date().toISOString()
        }
      })
      .select('id')
      .single();

    if (error || !file) {
      throw new Error(`Failed to create knowledge file: ${error?.message}`);
    }

    return file.id;
  }

  /**
   * Parse session data from database
   */
  private static parseSession(data: any): QnASession {
    console.log('parseSession called with data:', {
      id: data.id,
      captured_data: data.captured_data,
      captured_data_type: typeof data.captured_data,
      conversation_history: data.conversation_history,
      conversation_history_type: typeof data.conversation_history
    });

    return {
      ...data,
      conversation_history: data.conversation_history || [],
      captured_data: data.captured_data || {
        projectName: '',
        projectDescription: '',
        coreFeatures: [],
        targetAudience: '',
        technicalRequirements: [],
        timeline: '',
        budget: '',
        successMetrics: []
      },
      project_blueprint: data.project_blueprint || null,
      session_timeout_at: new Date(data.session_timeout_at),
      created_at: new Date(data.created_at),
      updated_at: new Date(data.updated_at),
      last_activity_at: new Date(data.last_activity_at)
    };
  }
}
