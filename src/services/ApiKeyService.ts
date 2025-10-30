/**
 * API Key Service for managing AI provider API keys
 * Handles retrieval and management of API keys from various sources
 */

import { supabase } from './supabase';

export class ApiKeyService {
  /**
   * Get the default Gemini API key
   * Priority: Supabase Secrets > Environment Variables > Fallback
   */
  static async getDefaultGeminiKey(): Promise<string | null> {
    try {
      // First, try to get from Supabase secrets via Edge Function
      const { data, error } = await supabase.functions.invoke('get-api-key', {
        body: { provider: 'gemini' }
      });

      if (!error && data?.apiKey) {
        // Suppress repeated logging in development
        // console.log('✅ Found Gemini API key in Supabase secrets');
        return data.apiKey;
      }

      if (error) {
        console.warn('Supabase secrets error:', error);
      }

      // Fallback to environment variables
      const envKey = import.meta.env.VITE_GEMINI_API_KEY;
      if (envKey) {
        console.log('✅ Found Gemini API key in environment variables');
        return envKey;
      }

      // Final fallback - return null
      console.warn('❌ No Gemini API key found in Supabase secrets or environment variables');
      console.warn('Make sure GEMINI_API_KEY is set in your Supabase project secrets');
      return null;
    } catch (error) {
      console.error('Error getting default Gemini API key:', error);

      // Fallback to environment variables
      const envKey = import.meta.env.VITE_GEMINI_API_KEY;
      return envKey || null;
    }
  }

  /**
   * Store a custom API key in Supabase secrets
   * This would typically be done via an Edge Function with admin privileges
   */
  static async storeApiKey(provider: string, apiKey: string): Promise<boolean> {
    try {
      const { data, error } = await supabase.functions.invoke('store-api-key', {
        body: { provider, apiKey }
      });

      if (error) {
        console.error('Error storing API key:', error);
        return false;
      }

      return data?.success || false;
    } catch (error) {
      console.error('Error storing API key:', error);
      return false;
    }
  }

  /**
   * Validate an API key format
   */
  static validateApiKey(provider: string, apiKey: string): { isValid: boolean; error?: string } {
    if (!apiKey || apiKey.trim().length === 0) {
      return { isValid: false, error: 'API key cannot be empty' };
    }

    switch (provider) {
      case 'gemini':
        // Gemini API keys typically start with 'AIza' and are 39 characters long
        if (!apiKey.startsWith('AIza') || apiKey.length !== 39) {
          return { isValid: false, error: 'Invalid Gemini API key format' };
        }
        break;

      case 'openai':
        // OpenAI API keys start with 'sk-' and are typically 51 characters long
        if (!apiKey.startsWith('sk-') || apiKey.length < 20) {
          return { isValid: false, error: 'Invalid OpenAI API key format' };
        }
        break;

      case 'anthropic':
        // Anthropic API keys start with 'sk-ant-' and are typically 67 characters long
        if (!apiKey.startsWith('sk-ant-') || apiKey.length < 20) {
          return { isValid: false, error: 'Invalid Anthropic API key format' };
        }
        break;

      case 'custom':
        // Custom providers - just check it's not empty
        break;

      default:
        return { isValid: false, error: 'Unknown provider' };
    }

    return { isValid: true };
  }

  /**
   * Test an API key by making a simple request
   */
  static async testApiKey(provider: string, apiKey: string): Promise<{ isValid: boolean; error?: string }> {
    try {
      switch (provider) {
        case 'gemini':
          return await this.testGeminiKey(apiKey);
        case 'openai':
          return await this.testOpenAIKey(apiKey);
        case 'anthropic':
          return await this.testAnthropicKey(apiKey);
        default:
          return { isValid: true }; // Custom providers - assume valid
      }
    } catch (error) {
      return { isValid: false, error: `Test failed: ${error}` };
    }
  }

  /**
   * Test Gemini API key
   */
  private static async testGeminiKey(apiKey: string): Promise<{ isValid: boolean; error?: string }> {
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);

      if (response.ok) {
        return { isValid: true };
      } else if (response.status === 400) {
        return { isValid: false, error: 'Invalid API key' };
      } else {
        return { isValid: false, error: `API error: ${response.status}` };
      }
    } catch (error) {
      return { isValid: false, error: `Network error: ${error}` };
    }
  }

  /**
   * Test OpenAI API key
   */
  private static async testOpenAIKey(apiKey: string): Promise<{ isValid: boolean; error?: string }> {
    try {
      const response = await fetch('https://api.openai.com/v1/models', {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        return { isValid: true };
      } else if (response.status === 401) {
        return { isValid: false, error: 'Invalid API key' };
      } else {
        return { isValid: false, error: `API error: ${response.status}` };
      }
    } catch (error) {
      return { isValid: false, error: `Network error: ${error}` };
    }
  }

  /**
   * Test Anthropic API key
   */
  private static async testAnthropicKey(apiKey: string): Promise<{ isValid: boolean; error?: string }> {
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': apiKey,
          'Content-Type': 'application/json',
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 1,
          messages: [{ role: 'user', content: 'test' }]
        })
      });

      if (response.ok || response.status === 400) { // 400 might be due to test content
        return { isValid: true };
      } else if (response.status === 401) {
        return { isValid: false, error: 'Invalid API key' };
      } else {
        return { isValid: false, error: `API error: ${response.status}` };
      }
    } catch (error) {
      return { isValid: false, error: `Network error: ${error}` };
    }
  }

  /**
   * Get API key source information
   */
  static getApiKeySource(): 'supabase-secrets' | 'environment' | 'none' {
    // This would be determined by where the key was actually retrieved from
    // For now, we'll check environment variables
    const envKey = import.meta.env.VITE_GEMINI_API_KEY;
    return envKey ? 'environment' : 'none';
  }
}
