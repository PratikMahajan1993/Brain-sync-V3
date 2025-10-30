import { GoogleGenerativeAI } from '@google/generative-ai';

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

if (!GEMINI_API_KEY) {
  throw new Error('VITE_GEMINI_API_KEY is not defined');
}

export class StreamingAIService {
  /**
   * Simple streaming text generation with no artificial delays
   */
  static async streamText(
    prompt: string,
    onChunk: (text: string) => void,
    onComplete: (fullText: string) => void,
    onError: (error: Error) => void,
    maxTokens: number = 6000
  ): Promise<void> {
    console.log('StreamingAIService.streamText called with:', {
      prompt: prompt ? prompt.substring(0, 100) + '...' : 'null/undefined',
      promptType: typeof prompt,
      promptNull: prompt === null,
      promptUndefined: prompt === undefined,
      maxTokens
    });

    try {
      const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({
        model: 'gemini-2.5-flash',
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: maxTokens,
        }
      });

      const result = await model.generateContentStream({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
      });

      let fullText = '';

      for await (const chunk of result.stream) {
        const chunkText = chunk.text();
        if (chunkText) {
          fullText += chunkText;
          onChunk(chunkText);
        }
      }

      onComplete(fullText);
    } catch (error) {
      console.error('StreamingAIService error:', error);
      onError(error instanceof Error ? error : new Error('Unknown streaming error'));
    }
  }
}
