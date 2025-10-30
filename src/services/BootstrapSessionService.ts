import type {
    AIAgentSuggestions,
    AgentWithGuidelines,
    AgentWithPrompt,
    BasicAgentInfo,
    BootstrapAIAgent,
    BootstrapError,
    BootstrapKnowledgeFile,
    BootstrapSession,
    FileRelationship,
    FinalReviewData,
    GeminiInteraction,
    GoalPriority,
    InitialAnalysis,
    KnowledgeFileTemplate,
    ProjectMetadata,
    ProjectSettingsSuggestions
} from '../types/bootstrap';
import { supabase } from './supabase';

export class BootstrapSessionService {
  /**
   * Create new bootstrap session
   */
  static async createSession(userId: string, initialPrompt: string): Promise<BootstrapSession> {
    try {
      const { data, error } = await supabase
        .from('project_bootstrap_sessions')
        .insert({
          user_id: userId,
          initial_prompt: initialPrompt,
          initial_prompt_timestamp: new Date().toISOString(),
          session_status: 'in_progress',
          current_step: 1,
          gemini_interaction_log: []
        })
        .select()
        .single();

      if (error) throw error;
      return data as BootstrapSession;
    } catch (error) {
      console.error('BootstrapSessionService.createSession error:', error);
      throw error;
    }
  }

  /**
   * Load existing session
   */
  static async getSession(sessionId: string): Promise<BootstrapSession | null> {
    try {
      const { data, error } = await supabase
        .from('project_bootstrap_sessions')
        .select('*')
        .eq('id', sessionId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') return null; // No rows returned
        throw error;
      }
      return data as BootstrapSession;
    } catch (error) {
      console.error('BootstrapSessionService.getSession error:', error);
      throw error;
    }
  }

  /**
   * Get user's in-progress sessions
   */
  static async getUserInProgressSessions(userId: string): Promise<BootstrapSession[]> {
    try {
      const { data, error } = await supabase
        .from('project_bootstrap_sessions')
        .select('*')
        .eq('user_id', userId)
        .eq('session_status', 'in_progress')
        .order('last_activity_at', { ascending: false });

      if (error) throw error;
      return (data || []) as BootstrapSession[];
    } catch (error) {
      console.error('BootstrapSessionService.getUserInProgressSessions error:', error);
      throw error;
    }
  }


  /**
   * Update session data (called on step save)
   */
  static async updateSession(sessionId: string, updates: Partial<BootstrapSession>): Promise<void> {
    try {
      const { error } = await supabase
        .from('project_bootstrap_sessions')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
          last_activity_at: new Date().toISOString()
        })
        .eq('id', sessionId);

      if (error) throw error;
    } catch (error) {
      console.error('BootstrapSessionService.updateSession error:', error);
      throw error;
    }
  }

  /**
   * Update current step
   */
  static async setCurrentStep(sessionId: string, step: number): Promise<void> {
    try {
      const { error } = await supabase
        .from('project_bootstrap_sessions')
        .update({
          current_step: step,
          updated_at: new Date().toISOString(),
          last_activity_at: new Date().toISOString()
        })
        .eq('id', sessionId);

      if (error) throw error;
    } catch (error) {
      console.error('BootstrapSessionService.setCurrentStep error:', error);
      throw error;
    }
  }

  /**
   * Log Gemini interaction
   */
  static async logGeminiInteraction(sessionId: string, interaction: GeminiInteraction): Promise<void> {
    try {
      // Get current log
      const { data: session, error: fetchError } = await supabase
        .from('project_bootstrap_sessions')
        .select('gemini_interaction_log')
        .eq('id', sessionId)
        .single();

      if (fetchError) throw fetchError;

      const currentLog = (session?.gemini_interaction_log || []) as GeminiInteraction[];
      const updatedLog = [...currentLog, interaction];

      const { error } = await supabase
        .from('project_bootstrap_sessions')
        .update({
          gemini_interaction_log: updatedLog,
          updated_at: new Date().toISOString(),
          last_activity_at: new Date().toISOString()
        })
        .eq('id', sessionId);

      if (error) throw error;
    } catch (error) {
      console.error('BootstrapSessionService.logGeminiInteraction error:', error);
      throw error;
    }
  }

  /**
   * Mark session as completed
   */
  static async completeSession(sessionId: string, projectId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('project_bootstrap_sessions')
        .update({
          session_status: 'completed',
          created_project_id: projectId,
          confirmed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          last_activity_at: new Date().toISOString()
        })
        .eq('id', sessionId);

      if (error) throw error;
    } catch (error) {
      console.error('BootstrapSessionService.completeSession error:', error);
      throw error;
    }
  }

  /**
   * Mark session as abandoned
   */
  static async abandonSession(sessionId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('project_bootstrap_sessions')
        .update({
          session_status: 'abandoned',
          updated_at: new Date().toISOString(),
          last_activity_at: new Date().toISOString()
        })
        .eq('id', sessionId);

      if (error) throw error;
    } catch (error) {
      console.error('BootstrapSessionService.abandonSession error:', error);
      throw error;
    }
  }


  /**
   * Save Step 1 data (initial prompt analysis)
   */
  static async saveStep1Data(
    sessionId: string,
    analysis: InitialAnalysis,
    geminiResponse: string,
    initialPrompt?: string
  ): Promise<void> {
    await this.updateSession(sessionId, {
      initial_prompt: initialPrompt,
      initial_prompt_timestamp: new Date().toISOString(),
      gemini_initial_analysis: analysis,
      gemini_initial_response: geminiResponse
    });
  }

  /**
   * Save Step 2 data (project settings)
   */
  static async saveStep2Data(
    sessionId: string,
    projectName: string,
    projectDescription: string,
    missionStatement: string,
    highLevelGoals: string[],
    suggestions: ProjectSettingsSuggestions
  ): Promise<void> {
    await this.updateSession(sessionId, {
      project_name: projectName,
      project_description: projectDescription,
      mission_statement: missionStatement,
      high_level_goals: highLevelGoals,
      project_settings_gemini_suggestions: suggestions,
      project_settings_saved_at: new Date().toISOString()
    });
  }

  /**
   * Save Step 3 data (knowledge file templates)
   */
  static async saveStep3Data(
    sessionId: string,
    knowledgeFiles: BootstrapKnowledgeFile[]
  ): Promise<void> {
    await this.updateSession(sessionId, {
      knowledge_files_data: knowledgeFiles,
      knowledge_files_saved_at: new Date().toISOString()
    });
  }

  /**
   * Save Step 4 data (knowledge file content - individual file)
   */
  static async saveStep4Data(
    sessionId: string,
    updatedFiles: BootstrapKnowledgeFile[]
  ): Promise<void> {
    await this.updateSession(sessionId, {
      knowledge_files_data: updatedFiles,
      knowledge_files_saved_at: new Date().toISOString()
    });
  }

  /**
   * Save Step 4 data for individual file with chunk metadata
   */
  static async saveStep4FileData(
    sessionId: string,
    fileSlug: string,
    updatedFile: any // FileWithChunks from component
  ): Promise<void> {
    try {
      // Get current session data
      const session = await this.getSession(sessionId);
      if (!session) {
        throw new Error('Session not found');
      }

      // Update the specific file in the array
      const files = (session.knowledge_files_data || []) as any[];
      const fileIndex = files.findIndex(f => f.slug === fileSlug);

      if (fileIndex === -1) {
        throw new Error(`File with slug ${fileSlug} not found in session`);
      }

      files[fileIndex] = updatedFile;

      // Save updated files array
      await this.updateSession(sessionId, {
        knowledge_files_data: files,
        knowledge_files_saved_at: new Date().toISOString()
      });
    } catch (error) {
      console.error('BootstrapSessionService.saveStep4FileData error:', error);
      throw error;
    }
  }

  /**
   * Get Step 4 file progress
   */
  static async getStep4Progress(sessionId: string): Promise<{
    totalFiles: number;
    completedFiles: number;
    filesWithChunks: string[];
  }> {
    try {
      const session = await this.getSession(sessionId);
      if (!session) {
        throw new Error('Session not found');
      }

      const files = (session.knowledge_files_data || []) as any[];
      const filesWithChunks = files
        .filter((f: any) => f.hasChunks === true)
        .map((f: any) => f.slug);

      return {
        totalFiles: files.length,
        completedFiles: filesWithChunks.length,
        filesWithChunks
      };
    } catch (error) {
      console.error('BootstrapSessionService.getStep4Progress error:', error);
      throw error;
    }
  }

  /**
   * Log Step 4 error
   */
  static async logStep4Error(
    sessionId: string,
    fileSlug: string,
    errorType: 'content_generation' | 'chunk_generation' | 'save_failed',
    error: Error
  ): Promise<void> {
    try {
      await this.logError(sessionId, 4, error, {
        fileSlug,
        errorType
      });
    } catch (logError) {
      console.error('BootstrapSessionService.logStep4Error error:', logError);
      // Don't throw - error logging shouldn't break the flow
    }
  }

  /**
   * Save Step 5 data (AI agents)
   */
  static async saveStep5Data(
    sessionId: string,
    aiAgents: BootstrapAIAgent[],
    suggestions: AIAgentSuggestions
  ): Promise<void> {
    await this.updateSession(sessionId, {
      ai_agents_data: aiAgents,
      ai_agents_gemini_suggestions: suggestions,
      ai_agents_saved_at: new Date().toISOString()
    });
  }

  /**
   * Save Step 6 data (final review)
   */
  static async saveStep6Data(
    sessionId: string,
    finalReviewData: FinalReviewData
  ): Promise<void> {
    await this.updateSession(sessionId, {
      final_review_data: finalReviewData,
      confirmed_at: new Date().toISOString()
    });
  }

  /**
   * Clean up old abandoned sessions (older than 7 days)
   */
  static async cleanupOldSessions(): Promise<void> {
    try {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const { error } = await supabase
        .from('project_bootstrap_sessions')
        .delete()
        .eq('session_status', 'abandoned')
        .lt('last_activity_at', sevenDaysAgo.toISOString());

      if (error) throw error;
    } catch (error) {
      console.error('BootstrapSessionService.cleanupOldSessions error:', error);
      // Don't throw - this is a cleanup operation
    }
  }

  // Enhanced session management methods
  /**
   * Update session name
   */
  static async updateSessionName(sessionId: string, name: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('project_bootstrap_sessions')
        .update({
          session_name: name,
          updated_at: new Date().toISOString(),
          last_activity_at: new Date().toISOString()
        })
        .eq('id', sessionId);

      if (error) throw error;
    } catch (error) {
      console.error('BootstrapSessionService.updateSessionName error:', error);
      throw error;
    }
  }

  /**
   * Get step completion status
   */
  static async getStepCompletionStatus(sessionId: string): Promise<Record<number, boolean>> {
    try {
      const { data, error } = await supabase
        .from('project_bootstrap_sessions')
        .select('step_completion_timestamps')
        .eq('id', sessionId)
        .single();

      if (error) throw error;

      const timestamps = data?.step_completion_timestamps as Record<string, string> || {};
      const status: Record<number, boolean> = {};

      for (let step = 1; step <= 7; step++) {
        status[step] = !!timestamps[step.toString()];
      }

      return status;
    } catch (error) {
      console.error('BootstrapSessionService.getStepCompletionStatus error:', error);
      throw error;
    }
  }

  /**
   * Mark step as complete
   */
  static async markStepComplete(sessionId: string, step: number): Promise<void> {
    try {
      // Get current timestamps
      const { data, error: fetchError } = await supabase
        .from('project_bootstrap_sessions')
        .select('step_completion_timestamps')
        .eq('id', sessionId)
        .single();

      if (fetchError) throw fetchError;

      const timestamps = (data?.step_completion_timestamps as Record<string, string>) || {};
      timestamps[step.toString()] = new Date().toISOString();

      const { error } = await supabase
        .from('project_bootstrap_sessions')
        .update({
          step_completion_timestamps: timestamps,
          updated_at: new Date().toISOString(),
          last_activity_at: new Date().toISOString()
        })
        .eq('id', sessionId);

      if (error) throw error;
    } catch (error) {
      console.error('BootstrapSessionService.markStepComplete error:', error);
      throw error;
    }
  }

  // Enhanced save methods for new data
  /**
   * Save project metadata
   */
  static async saveProjectMetadata(sessionId: string, metadata: ProjectMetadata): Promise<void> {
    try {
      const { error } = await supabase
        .from('project_bootstrap_sessions')
        .update({
          project_metadata: metadata,
          updated_at: new Date().toISOString(),
          last_activity_at: new Date().toISOString()
        })
        .eq('id', sessionId);

      if (error) throw error;
    } catch (error) {
      console.error('BootstrapSessionService.saveProjectMetadata error:', error);
      throw error;
    }
  }

  /**
   * Save goal priorities
   */
  static async saveGoalPriorities(sessionId: string, priorities: GoalPriority[]): Promise<void> {
    try {
      const { error } = await supabase
        .from('project_bootstrap_sessions')
        .update({
          goal_priorities: priorities,
          updated_at: new Date().toISOString(),
          last_activity_at: new Date().toISOString()
        })
        .eq('id', sessionId);

      if (error) throw error;
    } catch (error) {
      console.error('BootstrapSessionService.saveGoalPriorities error:', error);
      throw error;
    }
  }

  /**
   * Save knowledge file templates
   */
  static async saveKnowledgeFileTemplates(sessionId: string, templates: KnowledgeFileTemplate[]): Promise<void> {
    try {
      const { error } = await supabase
        .from('project_bootstrap_sessions')
        .update({
          knowledge_file_templates: templates,
          updated_at: new Date().toISOString(),
          last_activity_at: new Date().toISOString()
        })
        .eq('id', sessionId);

      if (error) throw error;
    } catch (error) {
      console.error('BootstrapSessionService.saveKnowledgeFileTemplates error:', error);
      throw error;
    }
  }

  /**
   * Save knowledge file relationships
   */
  static async saveKnowledgeFileRelationships(sessionId: string, relationships: FileRelationship[]): Promise<void> {
    try {
      const { error } = await supabase
        .from('project_bootstrap_sessions')
        .update({
          knowledge_file_relationships: relationships,
          updated_at: new Date().toISOString(),
          last_activity_at: new Date().toISOString()
        })
        .eq('id', sessionId);

      if (error) throw error;
    } catch (error) {
      console.error('BootstrapSessionService.saveKnowledgeFileRelationships error:', error);
      throw error;
    }
  }

  /**
   * Save AI agent usage guidelines
   */
  static async saveAIAgentUsageGuidelines(sessionId: string, agentId: string, guidelines: string): Promise<void> {
    try {
      // Get current guidelines array
      const { data, error: fetchError } = await supabase
        .from('project_bootstrap_sessions')
        .select('ai_agent_usage_guidelines')
        .eq('id', sessionId)
        .single();

      if (fetchError) throw fetchError;

      const currentGuidelines = (data?.ai_agent_usage_guidelines as string[]) || [];
      const updatedGuidelines = [...currentGuidelines, `${agentId}:${guidelines}`];

      const { error } = await supabase
        .from('project_bootstrap_sessions')
        .update({
          ai_agent_usage_guidelines: updatedGuidelines,
          updated_at: new Date().toISOString(),
          last_activity_at: new Date().toISOString()
        })
        .eq('id', sessionId);

      if (error) throw error;
    } catch (error) {
      console.error('BootstrapSessionService.saveAIAgentUsageGuidelines error:', error);
      throw error;
    }
  }

  // AI Agent management methods
  /**
   * Save AI agent roster (Step 5a)
   */
  static async saveAIAgentRoster(sessionId: string, agents: BasicAgentInfo[]): Promise<void> {
    try {
      const { error } = await supabase
        .from('project_bootstrap_sessions')
        .update({
          ai_agents_data: agents,
          ai_agents_saved_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          last_activity_at: new Date().toISOString()
        })
        .eq('id', sessionId);

      if (error) throw error;
    } catch (error) {
      console.error('BootstrapSessionService.saveAIAgentRoster error:', error);
      throw error;
    }
  }

  /**
   * Save AI agent system prompts (Step 5b)
   */
  static async saveAIAgentSystemPrompts(sessionId: string, agents: AgentWithPrompt[]): Promise<void> {
    try {
      const { error } = await supabase
        .from('project_bootstrap_sessions')
        .update({
          ai_agents_data: agents,
          ai_agents_saved_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          last_activity_at: new Date().toISOString()
        })
        .eq('id', sessionId);

      if (error) throw error;
    } catch (error) {
      console.error('BootstrapSessionService.saveAIAgentSystemPrompts error:', error);
      throw error;
    }
  }

  /**
   * Save AI agent usage guidelines for multiple agents (Step 5c)
   */
  static async saveAIAgentUsageGuidelinesBatch(sessionId: string, agents: AgentWithGuidelines[]): Promise<void> {
    try {
      const { error } = await supabase
        .from('project_bootstrap_sessions')
        .update({
          ai_agents_data: agents,
          ai_agents_saved_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          last_activity_at: new Date().toISOString()
        })
        .eq('id', sessionId);

      if (error) throw error;
    } catch (error) {
      console.error('BootstrapSessionService.saveAIAgentUsageGuidelines error:', error);
      throw error;
    }
  }

  // Error handling methods
  /**
   * Log error to database
   */
  static async logError(sessionId: string, step: number, error: Error, details?: any): Promise<void> {
    try {
      const { error: insertError } = await supabase
        .from('bootstrap_session_errors')
        .insert({
          session_id: sessionId,
          step_number: step,
          error_type: error.name || 'unknown',
          error_message: error.message,
          error_details: details || {},
          retry_count: 0,
          resolved: false
        });

      if (insertError) throw insertError;
    } catch (logError) {
      console.error('BootstrapSessionService.logError error:', logError);
      // Don't throw - error logging shouldn't break the flow
    }
  }

  /**
   * Get session errors
   */
  static async getSessionErrors(sessionId: string): Promise<BootstrapError[]> {
    try {
      const { data, error } = await supabase
        .from('bootstrap_session_errors')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as BootstrapError[];
    } catch (error) {
      console.error('BootstrapSessionService.getSessionErrors error:', error);
      throw error;
    }
  }

  /**
   * Retry failed step
   */
  static async retryFailedStep(sessionId: string, step: number): Promise<void> {
    try {
      // Increment retry count for errors in this step
      const { error } = await supabase
        .from('bootstrap_session_errors')
        .update({ retry_count: supabase.raw('retry_count + 1') })
        .eq('session_id', sessionId)
        .eq('step_number', step)
        .eq('resolved', false);

      if (error) throw error;
    } catch (error) {
      console.error('BootstrapSessionService.retryFailedStep error:', error);
      throw error;
    }
  }
}
