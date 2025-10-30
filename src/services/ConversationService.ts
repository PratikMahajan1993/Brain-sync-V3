/**
 * Conversation Service
 * Handles persistent conversation management for AI agents
 */

import { supabase } from './supabase';

export interface Conversation {
  id: string;
  project_id: string;
  specialist_id: string | null;
  title: string | null;
  is_active: boolean | null;
  context_window_size: number | null;
  total_messages: number | null;
  last_activity_at: string | null;
  conversation_metadata: any | null;
  created_by: string;
  created_at: string | null;
  updated_at: string | null;
}

export interface CreateConversationData {
  project_id: string;
  specialist_id: string;
  title?: string;
  context_window_size?: number;
}

export interface UpdateConversationData {
  title?: string;
  is_active?: boolean;
  context_window_size?: number;
  conversation_metadata?: Record<string, any>;
}

export class ConversationService {
  /**
   * Create a new conversation for an agent
   */
  static async createConversation(data: CreateConversationData): Promise<Conversation> {
    try {
      console.log('ConversationService.createConversation: Creating conversation with data', data);

      const user = await supabase.auth.getUser();
      console.log('ConversationService.createConversation: Current user', user.data.user?.id);

      const { data: conversation, error } = await supabase
        .from('conversations')
        .insert({
          project_id: data.project_id,
          specialist_id: data.specialist_id,
          title: data.title || `Conversation with ${data.specialist_id}`,
          context_window_size: data.context_window_size || 4000,
          is_active: true,
          total_messages: 0,
          last_activity_at: new Date().toISOString(),
          conversation_metadata: {},
          created_by: user.data.user?.id || ''
        })
        .select()
        .single();

      console.log('ConversationService.createConversation: Insert result', { conversation, error });

      if (error) {
        console.error('ConversationService.createConversation error:', error);
        throw new Error(`Failed to create conversation: ${error.message}`);
      }

      console.log('ConversationService.createConversation: Successfully created conversation', conversation);
      return conversation;
    } catch (error) {
      console.error('ConversationService.createConversation error:', error);
      throw error;
    }
  }

  /**
   * Get conversation by ID
   */
  static async getConversation(conversationId: string): Promise<Conversation | null> {
    try {
      const { data: conversation, error } = await supabase
        .from('conversations')
        .select('*')
        .eq('id', conversationId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null; // Conversation not found
        }
        console.error('ConversationService.getConversation error:', error);
        throw new Error(`Failed to get conversation: ${error.message}`);
      }

      return conversation;
    } catch (error) {
      console.error('ConversationService.getConversation error:', error);
      throw error;
    }
  }

  /**
   * Get or create conversation for an agent in a project
   */
  static async getOrCreateConversation(
    projectId: string,
    agentId: string,
    title?: string
  ): Promise<Conversation> {
    try {
      console.log('ConversationService.getOrCreateConversation: Looking for existing conversation', { projectId, agentId });

      // First, try to get existing active conversation
      const { data: existingConversation, error: fetchError } = await supabase
        .from('conversations')
        .select('*')
        .eq('project_id', projectId)
        .eq('specialist_id', agentId)
        .eq('is_active', true)
        .order('last_activity_at', { ascending: false })
        .limit(1)
        .single();

      console.log('ConversationService.getOrCreateConversation: Existing conversation search result', { existingConversation, fetchError });

      if (existingConversation && !fetchError) {
        console.log('ConversationService.getOrCreateConversation: Returning existing conversation', existingConversation);
        return existingConversation;
      }

      // If no active conversation exists, create a new one
      console.log('ConversationService.getOrCreateConversation: Creating new conversation', { projectId, agentId, title });
      const newConversation = await this.createConversation({
        project_id: projectId,
        specialist_id: agentId,
        title: title || `Conversation with Agent`
      });
      console.log('ConversationService.getOrCreateConversation: Created new conversation', newConversation);
      return newConversation;
    } catch (error) {
      console.error('ConversationService.getOrCreateConversation error:', error);
      throw error;
    }
  }

  /**
   * Get all conversations for a project
   */
  static async getProjectConversations(projectId: string): Promise<Conversation[]> {
    try {
      const { data: conversations, error } = await supabase
        .from('conversations')
        .select('*')
        .eq('project_id', projectId)
        .order('last_activity_at', { ascending: false });

      if (error) {
        console.error('ConversationService.getProjectConversations error:', error);
        throw new Error(`Failed to get project conversations: ${error.message}`);
      }

      return conversations || [];
    } catch (error) {
      console.error('ConversationService.getProjectConversations error:', error);
      throw error;
    }
  }

  /**
   * Get conversations for a specific agent
   */
  static async getAgentConversations(
    projectId: string,
    agentId: string
  ): Promise<Conversation[]> {
    try {
      const { data: conversations, error } = await supabase
        .from('conversations')
        .select('*')
        .eq('project_id', projectId)
        .eq('specialist_id', agentId)
        .order('last_activity_at', { ascending: false });

      if (error) {
        console.error('ConversationService.getAgentConversations error:', error);
        throw new Error(`Failed to get agent conversations: ${error.message}`);
      }

      return conversations || [];
    } catch (error) {
      console.error('ConversationService.getAgentConversations error:', error);
      throw error;
    }
  }

  /**
   * Update conversation
   */
  static async updateConversation(
    conversationId: string,
    data: UpdateConversationData
  ): Promise<Conversation> {
    try {
      const { data: conversation, error } = await supabase
        .from('conversations')
        .update({
          ...data,
          updated_at: new Date().toISOString()
        })
        .eq('id', conversationId)
        .select()
        .single();

      if (error) {
        console.error('ConversationService.updateConversation error:', error);
        throw new Error(`Failed to update conversation: ${error.message}`);
      }

      return conversation;
    } catch (error) {
      console.error('ConversationService.updateConversation error:', error);
      throw error;
    }
  }

  /**
   * Update conversation activity
   */
  static async updateConversationActivity(conversationId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('conversations')
        .update({
          last_activity_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', conversationId);

      if (error) {
        console.error('ConversationService.updateConversationActivity error:', error);
        throw new Error(`Failed to update conversation activity: ${error.message}`);
      }
    } catch (error) {
      console.error('ConversationService.updateConversationActivity error:', error);
      throw error;
    }
  }

  /**
   * Increment message count for a conversation
   */
  static async incrementMessageCount(conversationId: string): Promise<void> {
    try {
      const { error } = await supabase
        .rpc('increment_conversation_message_count', {
          conversation_id_param: conversationId
        });

      if (error) {
        // If RPC doesn't exist, update manually
        const { data: conversation } = await supabase
          .from('conversations')
          .select('total_messages')
          .eq('id', conversationId)
          .single();

        if (conversation) {
          await supabase
            .from('conversations')
            .update({
              total_messages: (conversation.total_messages || 0) + 1,
              last_activity_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            })
            .eq('id', conversationId);
        }
      }
    } catch (error) {
      console.error('ConversationService.incrementMessageCount error:', error);
      // Don't throw error for this - it's not critical
    }
  }

  /**
   * Archive conversation (set as inactive)
   */
  static async archiveConversation(conversationId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('conversations')
        .update({
          is_active: false,
          updated_at: new Date().toISOString()
        })
        .eq('id', conversationId);

      if (error) {
        console.error('ConversationService.archiveConversation error:', error);
        throw new Error(`Failed to archive conversation: ${error.message}`);
      }
    } catch (error) {
      console.error('ConversationService.archiveConversation error:', error);
      throw error;
    }
  }

  /**
   * Delete conversation and all related data
   */
  static async deleteConversation(conversationId: string): Promise<void> {
    try {
      console.log('ConversationService.deleteConversation: Attempting to delete conversation', conversationId);

      const { error } = await supabase
        .from('conversations')
        .delete()
        .eq('id', conversationId);

      console.log('ConversationService.deleteConversation: Delete result', { error });

      if (error) {
        console.error('ConversationService.deleteConversation error:', error);
        throw new Error(`Failed to delete conversation: ${error.message}`);
      }

      console.log('ConversationService.deleteConversation: Successfully deleted conversation', conversationId);
    } catch (error) {
      console.error('ConversationService.deleteConversation error:', error);
      throw error;
    }
  }

  /**
   * Get conversation history using database function
   */
  static async getAgentConversationHistory(
    agentId: string,
    projectId: string,
    limitCount: number = 50
  ): Promise<any[]> {
    try {
      const { data, error } = await supabase
        .rpc('get_agent_conversation_history', {
          agent_id_param: agentId,
          project_id_param: projectId,
          limit_count: limitCount
        });

      if (error) {
        console.error('ConversationService.getAgentConversationHistory error:', error);
        throw new Error(`Failed to get conversation history: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      console.error('ConversationService.getAgentConversationHistory error:', error);
      throw error;
    }
  }
}
