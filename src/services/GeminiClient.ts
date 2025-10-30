export interface GeminiContentResponse {
  text?: string;
}

export class GeminiClient {
  private static readonly MODEL_PRO = 'gemini-2.5-pro';
  private static readonly API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

  static getApiKey(): string {
    const key = import.meta.env.VITE_GEMINI_API_KEY as string;
    if (!key) throw new Error('Gemini API key not found (VITE_GEMINI_API_KEY)');
    return key;
  }

  static async generateJson(prompt: string, maxTokens = 4000): Promise<string> {
    const key = this.getApiKey();
    const url = `${this.API_BASE}/${this.MODEL_PRO}:generateContent?key=${key}`;
    const body = {
      contents: [{ parts: [{ text: prompt }]}],
      generationConfig: { temperature: 0.2, max_output_tokens: maxTokens },
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Gemini error: ${res.status} ${res.statusText} - ${err}`);
    }
    const data = await res.json();
    const text: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Gemini returned empty response');
    return text;
  }

  static async generateContent(prompt: string, maxTokens = 4000): Promise<string> {
    const key = this.getApiKey();
    const url = `${this.API_BASE}/${this.MODEL_PRO}:generateContent?key=${key}`;
    const body = {
      contents: [{ parts: [{ text: prompt }]}],
      generationConfig: { temperature: 0.3, max_output_tokens: maxTokens },
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Gemini error: ${res.status} ${res.statusText} - ${err}`);
    }
    const data = await res.json();
    const text: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Gemini returned empty response');
    return text;
  }
}


