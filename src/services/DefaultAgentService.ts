/**
 * Default Agent Service
 * Handles initialization of default agents for new projects
 */

import { DEFAULT_AGENTS } from '../agents/config/defaultAgents';
import type { AIAgent } from '../types/agent';
import { AgentService } from './AgentService';
import { ApiKeyService } from './ApiKeyService';

export class DefaultAgentService {
  /**
   * Initialize default agents for a new project
   */
  static async initializeDefaultAgents(
    projectId: string,
    createdBy: string
  ): Promise<AIAgent[]> {
    try {
      console.log(`Initializing default agents for project: ${projectId}`);

      // Get the default Gemini API key
      const defaultApiKey = await ApiKeyService.getDefaultGeminiKey();

      if (!defaultApiKey) {
        console.warn('No default Gemini API key found. Creating agents without API keys.');
      }

      // Create default agents
      const agents = await AgentService.createDefaultAgents(
        projectId,
        createdBy,
        defaultApiKey || undefined
      );

      console.log(`Successfully created ${agents.length} default agents`);
      return agents;
    } catch (error) {
      console.error('Error initializing default agents:', error);
      throw error;
    }
  }

  /**
   * Check if a project has default agents
   */
  static async hasDefaultAgents(projectId: string): Promise<boolean> {
    try {
      const agents = await AgentService.getAgents(projectId, { is_default: true });
      return agents.length > 0;
    } catch (error) {
      console.error('Error checking default agents:', error);
      return false;
    }
  }

  /**
   * Get default agent templates (for UI display)
   */
  static getDefaultAgentTemplates() {
    return DEFAULT_AGENTS;
  }

  /**
   * Create a specific default agent
   */
  static async createSpecificDefaultAgent(
    projectId: string,
    createdBy: string,
    templateName: string
  ): Promise<AIAgent | null> {
    try {
      const template = DEFAULT_AGENTS.find(t => t.name === templateName);
      if (!template) {
        throw new Error(`Template not found: ${templateName}`);
      }

      const defaultApiKey = await ApiKeyService.getDefaultGeminiKey();

      const agent = await AgentService.createAgent(projectId, {
        name: template.name,
        description: template.description,
        provider: template.provider,
        model: template.model,
        api_key: defaultApiKey || undefined,
        system_prompt: template.system_prompt,
        avatar_url: template.avatar_url,
        capabilities: template.capabilities
      }, createdBy);

      return agent;
    } catch (error) {
      console.error(`Error creating default agent ${templateName}:`, error);
      return null;
    }
  }

  /**
   * Update default agents with new API key
   */
  static async updateDefaultAgentsWithApiKey(
    projectId: string,
    apiKey: string
  ): Promise<AIAgent[]> {
    try {
      const defaultAgents = await AgentService.getAgents(projectId, { is_default: true });
      const updatedAgents: AIAgent[] = [];

      for (const agent of defaultAgents) {
        const updatedAgent = await AgentService.updateAgent(agent.id, {
          api_key: apiKey
        });
        updatedAgents.push(updatedAgent);
      }

      return updatedAgents;
    } catch (error) {
      console.error('Error updating default agents with API key:', error);
      throw error;
    }
  }

  /**
   * Reset default agents (delete and recreate)
   */
  static async resetDefaultAgents(
    projectId: string,
    createdBy: string
  ): Promise<AIAgent[]> {
    try {
      // Delete existing default agents
      const existingAgents = await AgentService.getAgents(projectId, { is_default: true });
      for (const agent of existingAgents) {
        await AgentService.deleteAgent(agent.id);
      }

      // Create new default agents
      return await this.initializeDefaultAgents(projectId, createdBy);
    } catch (error) {
      console.error('Error resetting default agents:', error);
      throw error;
    }
  }

  /**
   * Get agent statistics for a project
   */
  static async getAgentStatistics(projectId: string): Promise<{
    total: number;
    active: number;
    default: number;
    custom: number;
    byProvider: Record<string, number>;
  }> {
    try {
      const agents = await AgentService.getAgents(projectId);

      const stats = {
        total: agents.length,
        active: agents.filter(a => a.is_active).length,
        default: agents.filter(a => a.is_default).length,
        custom: agents.filter(a => !a.is_default).length,
        byProvider: {} as Record<string, number>
      };

      // Count by provider
      agents.forEach(agent => {
        stats.byProvider[agent.provider] = (stats.byProvider[agent.provider] || 0) + 1;
      });

      return stats;
    } catch (error) {
      console.error('Error getting agent statistics:', error);
      throw error;
    }
  }
}

