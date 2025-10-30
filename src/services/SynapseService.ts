/**
 * Synapse Service
 * Handles Synapse agent operations with file-level knowledge search
 */

import { ContextAssemblyService } from './ContextAssemblyService';
import { supabase } from './supabase';

export interface SynapseAnalysisRequest {
  projectId: string;
  query: string;
  analysisType: 'actions' | 'suggestions' | 'insights';
  context?: any;
}

export interface SynapseAnalysisResult {
  success: boolean;
  data?: any;
  error?: string;
}

export class SynapseService {
  /**
   * Perform Synapse analysis using file-level knowledge search
   */
  static async performAnalysis(request: SynapseAnalysisRequest): Promise<SynapseAnalysisResult> {
    try {
      // Use file-level search for Synapse analysis
      const assembledContext = await ContextAssemblyService.assembleContext(
        request.query,
        request.projectId,
        'synapse-agent', // Special ID for Synapse
        'synapse-conversation', // Special conversation ID
        {
          maxTokens: 4000,
          includeKnowledge: true,
          includeConversation: false, // Synapse doesn't need conversation history
          includeCrossAgent: false, // Synapse doesn't need cross-agent context
          includeProject: true,
          agentType: 'synapse' // Use file-level search
        }
      );

      const formattedContext = ContextAssemblyService.formatContextForAI(assembledContext);

      // Perform analysis based on type
      switch (request.analysisType) {
        case 'actions':
          return await this.analyzeActions(request, formattedContext);
        case 'suggestions':
          return await this.analyzeSuggestions(request, formattedContext);
        case 'insights':
          return await this.analyzeInsights(request, formattedContext);
        default:
          throw new Error(`Unknown analysis type: ${request.analysisType}`);
      }
    } catch (error) {
      console.error('Synapse analysis error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Analyze for actionable items
   */
  private static async analyzeActions(
    request: SynapseAnalysisRequest,
    context: string
  ): Promise<SynapseAnalysisResult> {
    try {
      // Use Gemini to analyze context and generate actions
      const geminiApiKey = import.meta.env.VITE_GEMINI_API_KEY;
      if (!geminiApiKey) {
        throw new Error('Gemini API key not found');
      }

      const prompt = `You are Synapse, an AI analysis agent for the Factory Pulse project.

Analyze the following context and identify actionable items that could improve the project:

Context:
${context}

Query: ${request.query}

Return ONLY a valid JSON object with this structure:
{
  "actions": [
    {
      "type": "merge|create|update|link|insight",
      "title": "Action title",
      "description": "Detailed description",
      "confidence": 0.85,
      "action_data": {
        "files_involved": ["file1", "file2"],
        "priority": "high|medium|low",
        "estimated_effort": "hours|days|weeks"
      }
    }
  ]
}

Focus on:
- Knowledge gaps that need filling
- Content that could be merged or linked
- Missing documentation or processes
- Optimization opportunities
- Pattern recognition across documents`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.3,
              maxOutputTokens: 2048,
            }
          })
        }
      );

      if (!response.ok) {
        throw new Error(`Gemini API error: ${response.statusText}`);
      }

      const data = await response.json();
      const content = data.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!content) {
        throw new Error('No content returned from Gemini');
      }

      // Parse JSON response
      const result = JSON.parse(content);

      // Store actions in database
      for (const action of result.actions) {
        await supabase
          .from('synapse_actions')
          .insert({
            project_id: request.projectId,
            action_type: action.type,
            title: action.title,
            description: action.description,
            confidence_score: action.confidence,
            status: 'pending',
            action_data: action.action_data
          });
      }

      return {
        success: true,
        data: result.actions
      };
    } catch (error) {
      console.error('Action analysis error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Analyze for suggestions
   */
  private static async analyzeSuggestions(
    request: SynapseAnalysisRequest,
    context: string
  ): Promise<SynapseAnalysisResult> {
    try {
      // Similar implementation for suggestions
      // This would analyze context and generate suggestions
      return {
        success: true,
        data: []
      };
    } catch (error) {
      console.error('Suggestion analysis error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Analyze for insights
   */
  private static async analyzeInsights(
    request: SynapseAnalysisRequest,
    context: string
  ): Promise<SynapseAnalysisResult> {
    try {
      // Similar implementation for insights
      // This would analyze context and generate insights
      return {
        success: true,
        data: []
      };
    } catch (error) {
      console.error('Insight analysis error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Get Synapse actions for a project
   */
  static async getActions(projectId: string): Promise<any[]> {
    try {
      const { data, error } = await supabase
        .from('synapse_actions')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching Synapse actions:', error);
      return [];
    }
  }

  /**
   * Get Synapse suggestions for a project
   */
  static async getSuggestions(projectId: string): Promise<any[]> {
    try {
      const { data, error } = await supabase
        .from('synapse_suggestions')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching Synapse suggestions:', error);
      return [];
    }
  }

  /**
   * Get Synapse insights for a project
   */
  static async getInsights(projectId: string): Promise<any[]> {
    try {
      const { data, error } = await supabase
        .from('synapse_insights')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching Synapse insights:', error);
      return [];
    }
  }
}
