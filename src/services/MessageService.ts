/**
 * Message Service
 * Handles persistent message storage and retrieval for conversations
 */

import { supabase } from './supabase';

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string | null;
  specialist_id: string | null;
  content: string;
  message_type: 'user' | 'ai' | 'system';
  token_count: number | null;
  context_sources: any | null;
  cross_agent_references: any | null;
  knowledge_references: any | null;
  metadata: any | null;
  created_at: string | null;
}

export interface CreateMessageData {
  conversation_id: string;
  sender_id?: string;
  specialist_id?: string;
  content: string;
  message_type: 'user' | 'ai' | 'system';
  token_count?: number;
  context_sources?: any[];
  cross_agent_references?: any[];
  knowledge_references?: any[];
  metadata?: Record<string, any>;
}

export interface MessageWithContext extends Message {
  context_sources: {
    type: 'knowledge' | 'cross_agent' | 'conversation';
    source_id: string;
    content: string;
    relevance_score: number;
  }[];
  cross_agent_references: {
    agent_id: string;
    agent_name: string;
    content: string;
    reference_type: string;
  }[];
  knowledge_references: {
    file_id: string;
    file_title: string;
    chunk_id: string;
    content: string;
    similarity_score: number;
  }[];
}

export class MessageService {
  /**
   * Create a new message
   */
  static async createMessage(data: CreateMessageData): Promise<Message> {
    try {
      const { data: message, error } = await supabase
        .from('messages')
        .insert({
          conversation_id: data.conversation_id,
          sender_id: data.sender_id || null,
          specialist_id: data.specialist_id || null,
          content: data.content,
          message_type: data.message_type,
          token_count: data.token_count || 0,
          context_sources: data.context_sources || [],
          cross_agent_references: data.cross_agent_references || [],
          knowledge_references: data.knowledge_references || [],
          metadata: data.metadata || {}
        })
        .select()
        .single();

      if (error) {
        console.error('MessageService.createMessage error:', error);
        throw new Error(`Failed to create message: ${error.message}`);
      }

      // Update conversation activity and message count
      await this.updateConversationActivity(data.conversation_id);

      return message;
    } catch (error) {
      console.error('MessageService.createMessage error:', error);
      throw error;
    }
  }

  /**
   * Get messages for a conversation
   */
  static async getConversationMessages(
    conversationId: string,
    limit: number = 50,
    offset: number = 0
  ): Promise<Message[]> {
    try {
      const { data: messages, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true })
        .range(offset, offset + limit - 1);

      if (error) {
        console.error('MessageService.getConversationMessages error:', error);
        throw new Error(`Failed to get conversation messages: ${error.message}`);
      }

      return messages || [];
    } catch (error) {
      console.error('MessageService.getConversationMessages error:', error);
      throw error;
    }
  }

  /**
   * Get recent messages for a conversation (for context)
   */
  static async getRecentMessages(
    conversationId: string,
    limit: number = 10
  ): Promise<Message[]> {
    try {
      const { data: messages, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('MessageService.getRecentMessages error:', error);
        throw new Error(`Failed to get recent messages: ${error.message}`);
      }

      return (messages || []).reverse(); // Return in chronological order
    } catch (error) {
      console.error('MessageService.getRecentMessages error:', error);
      throw error;
    }
  }

  /**
   * Get messages with context information
   */
  static async getMessagesWithContext(
    conversationId: string,
    limit: number = 50
  ): Promise<MessageWithContext[]> {
    try {
      const { data: messages, error } = await supabase
        .from('messages')
        .select(`
          *,
          context_sources,
          cross_agent_references,
          knowledge_references
        `)
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true })
        .limit(limit);

      if (error) {
        console.error('MessageService.getMessagesWithContext error:', error);
        throw new Error(`Failed to get messages with context: ${error.message}`);
      }

      return (messages || []) as MessageWithContext[];
    } catch (error) {
      console.error('MessageService.getMessagesWithContext error:', error);
      throw error;
    }
  }

  /**
   * Get message by ID
   */
  static async getMessage(messageId: string): Promise<Message | null> {
    try {
      const { data: message, error } = await supabase
        .from('messages')
        .select('*')
        .eq('id', messageId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null; // Message not found
        }
        console.error('MessageService.getMessage error:', error);
        throw new Error(`Failed to get message: ${error.message}`);
      }

      return message;
    } catch (error) {
      console.error('MessageService.getMessage error:', error);
      throw error;
    }
  }

  /**
   * Update message
   */
  static async updateMessage(
    messageId: string,
    updates: Partial<CreateMessageData>
  ): Promise<Message> {
    try {
      const { data: message, error } = await supabase
        .from('messages')
        .update(updates)
        .eq('id', messageId)
        .select()
        .single();

      if (error) {
        console.error('MessageService.updateMessage error:', error);
        throw new Error(`Failed to update message: ${error.message}`);
      }

      return message;
    } catch (error) {
      console.error('MessageService.updateMessage error:', error);
      throw error;
    }
  }

  /**
   * Delete message
   */
  static async deleteMessage(messageId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('messages')
        .delete()
        .eq('id', messageId);

      if (error) {
        console.error('MessageService.deleteMessage error:', error);
        throw new Error(`Failed to delete message: ${error.message}`);
      }
    } catch (error) {
      console.error('MessageService.deleteMessage error:', error);
      throw error;
    }
  }

  /**
   * Get conversation context using database function
   */
  static async getConversationContext(
    conversationId: string,
    maxTokens: number = 4000
  ): Promise<any[]> {
    try {
      const { data, error } = await supabase
        .rpc('assemble_conversation_context', {
          conversation_id_param: conversationId,
          max_tokens: maxTokens
        });

      if (error) {
        console.error('MessageService.getConversationContext error:', error);
        throw new Error(`Failed to get conversation context: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      console.error('MessageService.getConversationContext error:', error);
      throw error;
    }
  }

  /**
   * Update conversation activity when message is created
   */
  private static async updateConversationActivity(conversationId: string): Promise<void> {
    try {
      // Update conversation last activity
      const { error: conversationError } = await supabase
        .from('conversations')
        .update({
          last_activity_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', conversationId);

      if (conversationError) {
        console.error('MessageService.updateConversationActivity conversation error:', conversationError);
      }

      // Increment message count
      const { error: countError } = await supabase
        .rpc('increment_conversation_message_count', {
          conversation_id_param: conversationId
        });

      if (countError) {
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
              total_messages: (conversation.total_messages || 0) + 1
            })
            .eq('id', conversationId);
        }
      }
    } catch (error) {
      console.error('MessageService.updateConversationActivity error:', error);
      // Don't throw error for this - it's not critical
    }
  }

  /**
   * Calculate token count for a message (rough estimate)
   */
  static calculateTokenCount(content: string): number {
    // Rough estimation: 1 token ≈ 4 characters for English text
    return Math.ceil(content.length / 4);
  }

  /**
   * Create a user message
   */
  static async createUserMessage(
    conversationId: string,
    content: string,
    senderId: string,
    metadata?: Record<string, any>
  ): Promise<Message> {
    return this.createMessage({
      conversation_id: conversationId,
      sender_id: senderId,
      content,
      message_type: 'user',
      token_count: this.calculateTokenCount(content),
      metadata
    });
  }

  /**
   * Create an AI message
   */
  static async createAIMessage(
    conversationId: string,
    content: string,
    specialistId: string,
    contextSources?: any[],
    crossAgentReferences?: any[],
    knowledgeReferences?: any[],
    metadata?: Record<string, any>
  ): Promise<Message> {
    return this.createMessage({
      conversation_id: conversationId,
      specialist_id: specialistId,
      content,
      message_type: 'ai',
      token_count: this.calculateTokenCount(content),
      context_sources: contextSources,
      cross_agent_references: crossAgentReferences,
      knowledge_references: knowledgeReferences,
      metadata
    });
  }

  /**
   * Create a system message
   */
  static async createSystemMessage(
    conversationId: string,
    content: string,
    metadata?: Record<string, any>
  ): Promise<Message> {
    return this.createMessage({
      conversation_id: conversationId,
      content,
      message_type: 'system',
      token_count: this.calculateTokenCount(content),
      metadata
    });
  }

  /**
   * Delete all messages in a conversation
   */
  static async deleteConversationMessages(conversationId: string): Promise<void> {
    try {
      console.log('MessageService.deleteConversationMessages: Attempting to delete messages for conversation', conversationId);

      const { error } = await supabase
        .from('messages')
        .delete()
        .eq('conversation_id', conversationId);

      console.log('MessageService.deleteConversationMessages: Delete result', { error });

      if (error) {
        console.error('MessageService.deleteConversationMessages error:', error);
        throw error;
      }

      console.log('MessageService.deleteConversationMessages: Successfully deleted messages for conversation', conversationId);
    } catch (error) {
      console.error('MessageService.deleteConversationMessages error:', error);
      throw error;
    }
  }
}
