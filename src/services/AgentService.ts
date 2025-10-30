/**
 * Agent Service for AI Agent Management
 * Handles CRUD operations for AI agents with Supabase
 */

import { DEFAULT_AGENTS } from '../agents/config/defaultAgents';
import type {
  AgentFilterOptions,
  AgentValidationResult,
  AIAgent,
  CreateAgentInput,
  UpdateAgentInput
} from '../types/agent';
import EncryptionService from './EncryptionService';
import { supabase } from './supabase';

export class AgentService {
  /**
   * Get all agents for a project
   */
  static async getAgents(
    projectId: string,
    filters?: AgentFilterOptions
  ): Promise<AIAgent[]> {
    try {
      let query = supabase
        .from('ai_specialists')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false });

      // Apply filters
      if (filters?.status) {
        query = query.eq('is_active', filters.status === 'active');
      }

      if (filters?.provider) {
        query = query.eq('provider', filters.provider);
      }

      if (filters?.is_default !== undefined) {
        query = query.eq('is_default', filters.is_default);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching agents:', error);
        throw new Error(`Failed to fetch agents: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      console.error('AgentService.getAgents error:', error);
      throw error;
    }
  }

  /**
   * Get a single agent by ID
   */
  static async getAgent(agentId: string): Promise<AIAgent | null> {
    try {
      const { data, error } = await supabase
        .from('ai_specialists')
        .select('*')
        .eq('id', agentId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null; // Agent not found
        }
        throw new Error(`Failed to fetch agent: ${error.message}`);
      }

      return data;
    } catch (error) {
      console.error('AgentService.getAgent error:', error);
      throw error;
    }
  }

  /**
   * Create a new agent
   */
  static async createAgent(
    projectId: string,
    input: CreateAgentInput,
    createdBy: string
  ): Promise<AIAgent> {
    try {
      // Validate the input
      const validation = this.validateAgentInput(input);
      if (!validation.isValid) {
        throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
      }

      // Encrypt API key if provided
      let encryptedApiKey: string | undefined;
      if (input.api_key) {
        encryptedApiKey = await EncryptionService.encryptApiKey(input.api_key, projectId);
      }

      // Create the agent
      const agentData = {
        project_id: projectId,
        name: input.name,
        description: input.description,
        provider: input.provider,
        model: input.model,
        api_key_encrypted: encryptedApiKey,
        system_prompt: input.system_prompt,
        is_active: true,
        is_default: false,
        avatar_url: input.avatar_url,
        capabilities: input.capabilities,
        created_by: createdBy
      };

      const { data, error } = await supabase
        .from('ai_specialists')
        .insert(agentData)
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to create agent: ${error.message}`);
      }

      return data;
    } catch (error) {
      console.error('AgentService.createAgent error:', error);
      throw error;
    }
  }

  /**
   * Update an existing agent
   */
  static async updateAgent(
    agentId: string,
    input: UpdateAgentInput
  ): Promise<AIAgent> {
    try {
      // Get the current agent to check if we need to update the API key
      const currentAgent = await this.getAgent(agentId);
      if (!currentAgent) {
        throw new Error('Agent not found');
      }

      // Prepare update data
      const updateData: any = {
        updated_at: new Date().toISOString()
      };

      // Update basic fields
      if (input.name !== undefined) updateData.name = input.name;
      if (input.description !== undefined) updateData.description = input.description;
      if (input.provider !== undefined) updateData.provider = input.provider;
      if (input.model !== undefined) updateData.model = input.model;
      if (input.system_prompt !== undefined) updateData.system_prompt = input.system_prompt;
      if (input.is_active !== undefined) updateData.is_active = input.is_active;
      if (input.avatar_url !== undefined) updateData.avatar_url = input.avatar_url;
      if (input.capabilities !== undefined) updateData.capabilities = input.capabilities;

      // Handle API key update
      if (input.api_key !== undefined) {
        if (input.api_key === '') {
          // Remove API key
          updateData.api_key_encrypted = null;
        } else {
          // Encrypt new API key
          updateData.api_key_encrypted = await EncryptionService.encryptApiKey(
            input.api_key,
            currentAgent.project_id
          );
        }
      }

      const { data, error } = await supabase
        .from('ai_specialists')
        .update(updateData)
        .eq('id', agentId)
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to update agent: ${error.message}`);
      }

      return data;
    } catch (error) {
      console.error('AgentService.updateAgent error:', error);
      throw error;
    }
  }

  /**
   * Delete an agent
   */
  static async deleteAgent(agentId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('ai_specialists')
        .delete()
        .eq('id', agentId);

      if (error) {
        throw new Error(`Failed to delete agent: ${error.message}`);
      }
    } catch (error) {
      console.error('AgentService.deleteAgent error:', error);
      throw error;
    }
  }

  /**
   * Create default agents for a new project
   */
  static async createDefaultAgents(
    projectId: string,
    createdBy: string,
    defaultApiKey?: string
  ): Promise<AIAgent[]> {
    try {
      const agents: AIAgent[] = [];

      for (const template of DEFAULT_AGENTS) {
        // Use provided API key or get from Supabase secrets
        const apiKey = defaultApiKey || await this.getDefaultApiKey();

        const agentData = {
          project_id: projectId,
          name: template.name,
          description: template.description,
          provider: template.provider,
          model: template.model,
          api_key_encrypted: apiKey ? await EncryptionService.encryptApiKey(apiKey, projectId) : null,
          system_prompt: template.system_prompt,
          is_active: true,
          is_default: true,
          avatar_url: template.avatar_url,
          capabilities: template.capabilities,
          created_by: createdBy
        };

        const { data, error } = await supabase
          .from('ai_specialists')
          .insert(agentData)
          .select()
          .single();

        if (error) {
          console.error(`Error creating default agent ${template.name}:`, error);
          continue; // Continue with other agents
        }

        agents.push(data);
      }

      return agents;
    } catch (error) {
      console.error('AgentService.createDefaultAgents error:', error);
      throw error;
    }
  }

  /**
   * Get decrypted API key for an agent
   */
  static async getAgentApiKey(agent: AIAgent): Promise<string | null> {
    try {
      if (!agent.api_key_encrypted) {
        return null;
      }

      return await EncryptionService.decryptApiKey(
        agent.api_key_encrypted,
        agent.project_id
      );
    } catch (error) {
      console.error('AgentService.getAgentApiKey error:', error);
      return null;
    }
  }

  /**
   * Validate agent input
   */
  static validateAgentInput(input: CreateAgentInput): AgentValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Required field validation
    if (!input.name?.trim()) {
      errors.push('Agent name is required');
    }

    if (!input.description?.trim()) {
      errors.push('Agent description is required');
    }

    if (!input.system_prompt?.trim()) {
      errors.push('System prompt is required');
    }

    // Provider validation
    if (!['gemini', 'openai', 'anthropic', 'custom'].includes(input.provider)) {
      errors.push('Invalid provider');
    }

    // API key validation
    if (input.provider !== 'gemini' && !input.api_key?.trim()) {
      warnings.push('API key is recommended for non-Gemini providers');
    }

    // Capabilities validation
    if (!input.capabilities || input.capabilities.length === 0) {
      warnings.push('No capabilities specified');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Get default API key from Supabase secrets or environment
   */
  private static async getDefaultApiKey(): Promise<string | null> {
    try {
      // Try to get from Supabase secrets (this would need an Edge Function)
      // For now, we'll use environment variables
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
      return apiKey || null;
    } catch (error) {
      console.error('Error getting default API key:', error);
      return null;
    }
  }

  /**
   * Toggle agent active status
   */
  static async toggleAgentStatus(agentId: string): Promise<AIAgent> {
    try {
      const currentAgent = await this.getAgent(agentId);
      if (!currentAgent) {
        throw new Error('Agent not found');
      }

      return await this.updateAgent(agentId, {
        is_active: !currentAgent.is_active
      });
    } catch (error) {
      console.error('AgentService.toggleAgentStatus error:', error);
      throw error;
    }
  }

  /**
   * Search agents by name or description
   */
  static async searchAgents(
    projectId: string,
    searchQuery: string
  ): Promise<AIAgent[]> {
    try {
      const { data, error } = await supabase
        .from('ai_specialists')
        .select('*')
        .eq('project_id', projectId)
        .or(`name.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%`)
        .order('created_at', { ascending: false });

      if (error) {
        throw new Error(`Failed to search agents: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      console.error('AgentService.searchAgents error:', error);
      throw error;
    }
  }
}

