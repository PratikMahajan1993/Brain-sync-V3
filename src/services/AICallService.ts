/**
 * AI Call Service
 * Handles API calls to various AI providers (Gemini, OpenAI, Anthropic)
 */

import type { AIAgent, AgentAPIConfig, AgentConversationContext, AgentResponse } from '../types/agent';
import { AgentService } from './AgentService';
import { ContextAssemblyService } from './ContextAssemblyService';

export class AICallService {
  /**
   * Make an AI call using the specified agent
   */
  static async callAgent(
    agent: AIAgent,
    message: string,
    context?: AgentConversationContext
  ): Promise<AgentResponse> {
    try {
      // Get the API key for the agent
      let apiKey = await AgentService.getAgentApiKey(agent);

      // If agent doesn't have its own API key, use the default one
      if (!apiKey) {
        console.log(`Agent ${agent.name} doesn't have its own API key, using default...`);
        const { ApiKeyService } = await import('./ApiKeyService');
        apiKey = await ApiKeyService.getDefaultGeminiKey();

        if (!apiKey) {
          throw new Error(`No API key available for agent: ${agent.name}. Please check your Supabase secrets or environment variables.`);
        }
      }

      // Assemble enhanced context using RAG (all agents use chunk-level search)
      let enhancedContext = '';
      if (context?.project_id && context?.conversation_id) {
        try {
          const assembledContext = await ContextAssemblyService.assembleContext(
            message,
            context.project_id,
            agent.id,
            context.conversation_id,
            {
              maxTokens: 3000, // Leave room for response
              includeKnowledge: true,
              includeConversation: true,
              includeCrossAgent: true,
              includeProject: true,
              agentType: 'other' // All chat agents use chunk-level search
            }
          );

          enhancedContext = ContextAssemblyService.formatContextForAI(assembledContext);
          console.log(`Assembled context for ${agent.name}:`, {
            sources: assembledContext.sources.length,
            tokens: assembledContext.totalTokens,
            quality: assembledContext.qualityScore
          });
        } catch (error) {
          console.error('Error assembling context:', error);
          // Continue without enhanced context
        }
      }

      // Prepare the API configuration
      const config: AgentAPIConfig = {
        provider: agent.provider,
        model: agent.model,
        api_key: apiKey,
        system_prompt: agent.system_prompt || '',
        max_tokens: 4096,
        temperature: 0.7,
        top_p: 0.9
      };

      // Make the API call based on provider
      switch (agent.provider) {
        case 'gemini':
          return await this.callGeminiAPI(config, message, context, enhancedContext);
        case 'openai':
          return await this.callOpenAIAPI(config, message, context);
        case 'anthropic':
          return await this.callAnthropicAPI(config, message, context);
        default:
          throw new Error(`Unsupported provider: ${agent.provider}`);
      }
    } catch (error) {
      console.error('Error calling agent:', error);
      throw error;
    }
  }

  /**
   * Call Gemini API with streaming support
   */
  static async callAgentStreaming(
    agent: AIAgent,
    message: string,
    context?: AgentConversationContext,
    onChunk?: (chunk: string) => void
  ): Promise<AgentResponse> {
    try {
      // Get the API key for the agent
      let apiKey = await AgentService.getAgentApiKey(agent);

      // If agent doesn't have its own API key, use the default one
      if (!apiKey) {
        console.log(`Agent ${agent.name} doesn't have its own API key, using default...`);
        const { ApiKeyService } = await import('./ApiKeyService');
        apiKey = await ApiKeyService.getDefaultGeminiKey();

        if (!apiKey) {
          throw new Error(`No API key available for agent: ${agent.name}. Please check your Supabase secrets or environment variables.`);
        }
      }

      // Assemble enhanced context using RAG (all agents use chunk-level search)
      let enhancedContext = '';
      if (context?.project_id && context?.conversation_id) {
        try {
          const { ContextAssemblyService } = await import('./ContextAssemblyService');
          const assembledContext = await ContextAssemblyService.assembleContext(
            message,
            context.project_id,
            agent.id,
            context.conversation_id,
            {
              maxTokens: 3000,
              includeKnowledge: true,
              includeConversation: true,
              includeCrossAgent: true,
              includeProject: true,
              agentType: 'other' // All chat agents use chunk-level search
            }
          );

          enhancedContext = ContextAssemblyService.formatContextForAI(assembledContext);
        } catch (error) {
          console.warn('Context assembly failed (this is normal if no knowledge files exist):', error);
          // Continue without context - this is fine for basic chat
        }
      }

      // Prepare the API configuration
      const config: AgentAPIConfig = {
        provider: agent.provider,
        model: agent.model,
        api_key: apiKey,
        system_prompt: agent.system_prompt || '',
        max_tokens: 4096,
        temperature: 0.7,
        top_p: 0.9
      };

      // Use non-streaming API for reliability
      return await this.callGeminiAPI(config, message, context, enhancedContext);
    } catch (error) {
      console.error('Error calling agent with streaming:', error);
      throw error;
    }
  }

  /**
   * Call Gemini API
   */
  private static async callGeminiAPI(
    config: AgentAPIConfig,
    message: string,
    context?: AgentConversationContext,
    enhancedContext?: string
  ): Promise<AgentResponse> {
    try {
      const startTime = Date.now();

      // Prepare the conversation history
      const conversationHistory = context?.conversation_history || [];

      // Build the full prompt with system prompt and context
      let fullPrompt = config.system_prompt;

      // Add enhanced context from RAG system
      if (enhancedContext) {
        fullPrompt += `\n\n## Context Information\n${enhancedContext}`;
      }

      // Add project context if available (fallback)
      if (context?.project_context) {
        const { mission_statement, high_level_goals, recent_activities } = context.project_context;

        if (mission_statement) {
          fullPrompt += `\n\nProject Mission: ${mission_statement}`;
        }

        if (high_level_goals && high_level_goals.length > 0) {
          fullPrompt += `\n\nHigh-Level Goals:\n${high_level_goals.map(goal => `- ${goal}`).join('\n')}`;
        }

        if (recent_activities && recent_activities.length > 0) {
          fullPrompt += `\n\nRecent Activities:\n${recent_activities.map(activity => `- ${activity}`).join('\n')}`;
        }
      }

      // Add conversation history
      if (conversationHistory.length > 0) {
        fullPrompt += '\n\nConversation History:';
        conversationHistory.forEach(msg => {
          fullPrompt += `\n${msg.role}: ${msg.content}`;
        });
      }

      // Add the current message
      fullPrompt += `\n\nUser: ${message}`;
      fullPrompt += '\n\nAssistant:';

      // Make the API call

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${config.model}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': config.api_key,
          },
          body: JSON.stringify({
            contents: [{
              parts: [{
                text: fullPrompt
              }]
            }],
            generationConfig: {
              temperature: config.temperature,
              topP: config.top_p,
              maxOutputTokens: config.max_tokens,
            },
            safetySettings: [
              {
                category: "HARM_CATEGORY_HARASSMENT",
                threshold: "BLOCK_MEDIUM_AND_ABOVE"
              },
              {
                category: "HARM_CATEGORY_HATE_SPEECH",
                threshold: "BLOCK_MEDIUM_AND_ABOVE"
              },
              {
                category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
                threshold: "BLOCK_MEDIUM_AND_ABOVE"
              },
              {
                category: "HARM_CATEGORY_DANGEROUS_CONTENT",
                threshold: "BLOCK_MEDIUM_AND_ABOVE"
              }
            ]
          })
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`Gemini API error: ${response.status} - ${errorData.error?.message || response.statusText}`);
      }

      const data = await response.json();
      const responseTime = Date.now() - startTime;

      if (!data.candidates || data.candidates.length === 0) {
        console.error('No candidates in response:', data);
        throw new Error('No response generated from Gemini API');
      }

      const content = data.candidates[0].content.parts[0].text;
      console.log('Extracted content:', content);

      return {
        content,
        agent_id: config.provider, // We'll use provider as agent_id for now
        agent_name: config.provider,
        timestamp: new Date().toISOString(),
        metadata: {
          tokens_used: data.usageMetadata?.totalTokenCount || 0,
          response_time: responseTime,
          model_used: config.model
        }
      };
    } catch (error) {
      console.error('Gemini API call error:', error);
      throw error;
    }
  }

  /**
   * Call Gemini API with streaming
   */
  private static async callGeminiAPIStreaming(
    config: AgentAPIConfig,
    message: string,
    context?: AgentConversationContext,
    enhancedContext?: string,
    onChunk?: (chunk: string) => void
  ): Promise<AgentResponse> {
    try {
      const startTime = Date.now();

      // Prepare the conversation history
      const conversationHistory = context?.conversation_history || [];

      // Build the full prompt with system prompt and context
      let fullPrompt = config.system_prompt;

      // Add enhanced context from RAG system
      if (enhancedContext) {
        fullPrompt += `\n\n## Context Information\n${enhancedContext}`;
      }

      // Add project context if available (fallback)
      if (context?.project_context) {
        const { mission_statement, high_level_goals, recent_activities } = context.project_context;

        if (mission_statement) {
          fullPrompt += `\n\nProject Mission: ${mission_statement}`;
        }

        if (high_level_goals && high_level_goals.length > 0) {
          fullPrompt += `\n\nHigh-Level Goals:\n${high_level_goals.map(goal => `- ${goal}`).join('\n')}`;
        }

        if (recent_activities && recent_activities.length > 0) {
          fullPrompt += `\n\nRecent Activities:\n${recent_activities.map(activity => `- ${activity}`).join('\n')}`;
        }
      }

      // Add conversation history
      if (conversationHistory.length > 0) {
        fullPrompt += '\n\nConversation History:';
        conversationHistory.forEach(msg => {
          fullPrompt += `\n${msg.role}: ${msg.content}`;
        });
      }

      // Add the current user message
      fullPrompt += `\n\nUser: ${message}\n\nAssistant:`;

      // Prepare the request body for streaming
      const requestBody = {
        contents: [{
          parts: [{ text: fullPrompt }]
        }],
        generationConfig: {
          temperature: config.temperature,
          topP: config.top_p,
          maxOutputTokens: config.max_tokens,
        }
      };

      // Make streaming request with proper authentication header
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${config.model}:streamGenerateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': config.api_key,
          },
          body: JSON.stringify(requestBody)
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`Gemini API error: ${response.status} - ${errorData.error?.message || response.statusText}`);
      }

      // Process streaming response
      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body reader available');
      }

      let fullContent = '';
      const decoder = new TextDecoder();

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));
                if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
                  const text = data.candidates[0].content.parts[0].text;
                  fullContent += text;

                  // Call the chunk callback if provided
                  if (onChunk) {
                    onChunk(text);
                  }
                }
              } catch (e) {
                // Ignore malformed JSON chunks
                continue;
              }
            }
          }
        }
      } finally {
        reader.releaseLock();
      }

      const responseTime = Date.now() - startTime;

      return {
        content: fullContent,
        agent_id: config.provider,
        agent_name: config.provider,
        timestamp: new Date().toISOString(),
        metadata: {
          tokens_used: Math.ceil(fullContent.length / 4), // Rough estimation
          response_time: responseTime,
          model_used: config.model
        }
      };
    } catch (error) {
      console.error('Gemini API streaming call error:', error);
      throw error;
    }
  }

  /**
   * Call OpenAI API
   */
  private static async callOpenAIAPI(
    config: AgentAPIConfig,
    message: string,
    context?: AgentConversationContext
  ): Promise<AgentResponse> {
    try {
      const startTime = Date.now();

      // Prepare messages array
      const messages = [
        { role: 'system', content: config.system_prompt }
      ];

      // Add conversation history
      if (context?.conversation_history) {
        context.conversation_history.forEach(msg => {
          messages.push({
            role: msg.role as 'user' | 'assistant' | 'system',
            content: msg.content
          });
        });
      }

      // Add current message
      messages.push({ role: 'user', content: message });

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${config.api_key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: config.model,
          messages,
          max_tokens: config.max_tokens,
          temperature: config.temperature,
          top_p: config.top_p,
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`OpenAI API error: ${response.status} - ${errorData.error?.message || response.statusText}`);
      }

      const data = await response.json();
      const responseTime = Date.now() - startTime;

      return {
        content: data.choices[0].message.content,
        agent_id: config.provider,
        agent_name: config.provider,
        timestamp: new Date().toISOString(),
        metadata: {
          tokens_used: data.usage?.total_tokens || 0,
          response_time: responseTime,
          model_used: config.model
        }
      };
    } catch (error) {
      console.error('OpenAI API call error:', error);
      throw error;
    }
  }

  /**
   * Call Anthropic API
   */
  private static async callAnthropicAPI(
    config: AgentAPIConfig,
    message: string,
    context?: AgentConversationContext
  ): Promise<AgentResponse> {
    try {
      const startTime = Date.now();

      // Prepare messages array
      const messages = [];

      // Add conversation history
      if (context?.conversation_history) {
        context.conversation_history.forEach(msg => {
          if (msg.role !== 'system') {
            messages.push({
              role: msg.role as 'user' | 'assistant',
              content: msg.content
            });
          }
        });
      }

      // Add current message
      messages.push({ role: 'user', content: message });

      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': config.api_key,
          'Content-Type': 'application/json',
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: config.model,
          max_tokens: config.max_tokens,
          temperature: config.temperature,
          system: config.system_prompt,
          messages
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`Anthropic API error: ${response.status} - ${errorData.error?.message || response.statusText}`);
      }

      const data = await response.json();
      const responseTime = Date.now() - startTime;

      return {
        content: data.content[0].text,
        agent_id: config.provider,
        agent_name: config.provider,
        timestamp: new Date().toISOString(),
        metadata: {
          tokens_used: data.usage?.input_tokens + data.usage?.output_tokens || 0,
          response_time: responseTime,
          model_used: config.model
        }
      };
    } catch (error) {
      console.error('Anthropic API call error:', error);
      throw error;
    }
  }

  /**
   * Stream an AI response (for real-time chat)
   */
  static async streamAgentResponse(
    agent: AIAgent,
    message: string,
    context?: AgentConversationContext,
    onChunk?: (chunk: string) => void
  ): Promise<AgentResponse> {
    // For now, we'll implement basic streaming for Gemini
    // In a full implementation, you'd use Server-Sent Events or WebSockets

    if (agent.provider === 'gemini') {
      return await this.streamGeminiResponse(agent, message, context, onChunk);
    } else {
      // Fallback to regular call for other providers
      return await this.callAgent(agent, message, context);
    }
  }

  /**
   * Stream Gemini response
   */
  private static async streamGeminiResponse(
    agent: AIAgent,
    message: string,
    context?: AgentConversationContext,
    onChunk?: (chunk: string) => void
  ): Promise<AgentResponse> {
    // This is a simplified implementation
    // In production, you'd implement proper streaming
    const response = await this.callAgent(agent, message, context);

    if (onChunk) {
      // Simulate streaming by breaking the response into chunks
      const words = response.content.split(' ');
      for (let i = 0; i < words.length; i++) {
        onChunk(words[i] + (i < words.length - 1 ? ' ' : ''));
        await new Promise(resolve => setTimeout(resolve, 50)); // Simulate delay
      }
    }

    return response;
  }

  /**
   * Test an agent's API key and configuration
   */
  static async testAgent(agent: AIAgent): Promise<{ success: boolean; error?: string }> {
    try {
      const testMessage = "Hello, this is a test message. Please respond with 'Test successful' to confirm the connection.";
      await this.callAgent(agent, testMessage);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Get estimated cost for a message (if supported by provider)
   */
  static async getEstimatedCost(
    _agent: AIAgent,
    _message: string,
    _context?: AgentConversationContext
  ): Promise<{ estimatedCost: number; currency: string } | null> {
    // This would integrate with provider pricing APIs
    // For now, return null to indicate cost estimation is not available
    return null;
  }
}
