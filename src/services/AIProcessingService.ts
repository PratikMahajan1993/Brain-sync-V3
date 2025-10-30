import { GoogleGenerativeAI } from '@google/generative-ai';

export interface ProcessedFileResult {
  success: boolean;
  content?: string;
  title?: string;
  summary?: string;
  tags?: string[];
  fileType?: string;
  error?: string;
}

export interface ProcessingProgress {
  stage: 'detecting' | 'processing' | 'analyzing' | 'generating' | 'completed';
  progress: number;
  message: string;
}

export class AIProcessingService {
  private genAI: GoogleGenerativeAI;
  private model: any;

  constructor() {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('Gemini API key not found in environment variables');
    }

    this.genAI = new GoogleGenerativeAI(apiKey);
    this.model = this.genAI.getGenerativeModel({
      model: "gemini-2.5-flash", // Using Gemini 2.5 Flash as requested
      generationConfig: {
        temperature: 0.1,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 8192,
      }
    });
  }

  /**
   * Parse JSON response from Gemini - simplified approach
   */
  private parseGeminiJsonResponse(text: string): any {
    try {
      console.log('Raw Gemini response:', text);

      // Remove markdown code blocks if present
      let cleanedText = text.replace(/```json\s*|\s*```/g, '').trim();

      // Try to extract JSON from the response if it's embedded in other text
      const jsonMatch = cleanedText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        cleanedText = jsonMatch[0];
      }

      console.log('Cleaned JSON text:', cleanedText);

      return JSON.parse(cleanedText);
    } catch (error) {
      console.error('Failed to parse Gemini JSON response:', error);
      console.error('Raw response:', text);

      // Simple fallback: return basic structure
      console.log('Using simple fallback...');
      return {
        title: 'Processed Document',
        content: text,
        summary: 'Document processed successfully',
        tags: ['general']
      };
    }
  }




  /**
   * Detect file type and determine processing strategy
   */
  private detectFileType(file: File): string {
    const mimeType = file.type.toLowerCase();
    const fileName = file.name.toLowerCase();

    if (mimeType.includes('pdf') || fileName.endsWith('.pdf')) {
      return 'pdf';
    } else if (mimeType.includes('image/') || /\.(jpg|jpeg|png|gif|webp)$/i.test(fileName)) {
      return 'image';
    } else if (mimeType.includes('text/') || fileName.endsWith('.txt') || fileName.endsWith('.md')) {
      return 'text';
    } else {
      return 'unknown';
    }
  }

  /**
   * Convert file to base64 for Gemini processing
   */
  private async fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        // Remove data URL prefix to get just the base64 data
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  /**
   * Process PDF files using Gemini Vision
   */
  private async processPDF(file: File, onProgress: (progress: ProcessingProgress) => void): Promise<ProcessedFileResult> {
    try {
      onProgress({
        stage: 'processing',
        progress: 20,
        message: 'Converting PDF to base64...'
      });

      const base64Data = await this.fileToBase64(file);

      onProgress({
        stage: 'processing',
        progress: 40,
        message: 'Sending PDF to Gemini for analysis...'
      });

      const prompt = `Analyze this PDF document and convert it into a well-structured Markdown file.

Please:
1. Extract all text content while preserving the structure
2. Identify headings, subheadings, lists, tables, and other formatting
3. Convert the content into clean, readable Markdown format
4. Generate a descriptive title based on the content
5. Create a concise summary (2-3 sentences)
6. Extract 5-10 relevant tags/keywords

Return ONLY a valid JSON object in this exact format (no markdown code blocks, no additional text, no explanations):
{
  "title": "Document Title",
  "content": "# Document Title\n\n[Full markdown content here]",
  "summary": "Brief summary of the document",
  "tags": ["tag1", "tag2", "tag3"]
}

IMPORTANT:
- Use double quotes for all strings
- No trailing commas
- No single quotes
- No markdown formatting around the JSON
- Ensure all strings are properly escaped`;

      const result = await this.model.generateContent([
        prompt,
        {
          inlineData: {
            data: base64Data,
            mimeType: file.type
          }
        }
      ]);

      const response = await result.response;
      const text = response.text();

      onProgress({
        stage: 'analyzing',
        progress: 80,
        message: 'Processing Gemini response...'
      });

      // Parse the JSON response
      const parsedResult = this.parseGeminiJsonResponse(text);

      return {
        success: true,
        content: parsedResult.content,
        title: parsedResult.title,
        summary: parsedResult.summary,
        tags: parsedResult.tags,
        fileType: 'pdf'
      };

    } catch (error) {
      console.error('PDF processing error:', error);
      return {
        success: false,
        error: `PDF processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Process image files using Gemini Vision
   */
  private async processImage(file: File, onProgress: (progress: ProcessingProgress) => void): Promise<ProcessedFileResult> {
    try {
      onProgress({
        stage: 'processing',
        progress: 20,
        message: 'Converting image to base64...'
      });

      const base64Data = await this.fileToBase64(file);

      onProgress({
        stage: 'processing',
        progress: 40,
        message: 'Sending image to Gemini for analysis...'
      });

      const prompt = `Analyze this image and extract all text content, then convert it into a well-structured Markdown file.

Please:
1. Perform OCR to extract all visible text
2. Identify the structure and layout of the content
3. Convert the extracted content into clean, readable Markdown format
4. Generate a descriptive title based on the content
5. Create a concise summary (2-3 sentences)
6. Extract 5-10 relevant tags/keywords

If the image contains diagrams, charts, or visual elements, describe them in the content.

Return ONLY a valid JSON object in this exact format (no markdown code blocks, no additional text, no explanations):
{
  "title": "Document Title",
  "content": "# Document Title\n\n[Full markdown content here]",
  "summary": "Brief summary of the document",
  "tags": ["tag1", "tag2", "tag3"]
}

IMPORTANT:
- Use double quotes for all strings
- No trailing commas
- No single quotes
- No markdown formatting around the JSON
- Ensure all strings are properly escaped`;

      const result = await this.model.generateContent([
        prompt,
        {
          inlineData: {
            data: base64Data,
            mimeType: file.type
          }
        }
      ]);

      const response = await result.response;
      const text = response.text();

      onProgress({
        stage: 'analyzing',
        progress: 80,
        message: 'Processing Gemini response...'
      });

      // Parse the JSON response
      const parsedResult = this.parseGeminiJsonResponse(text);

      return {
        success: true,
        content: parsedResult.content,
        title: parsedResult.title,
        summary: parsedResult.summary,
        tags: parsedResult.tags,
        fileType: 'image'
      };

    } catch (error) {
      console.error('Image processing error:', error);
      return {
        success: false,
        error: `Image processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Process text files using Gemini Text
   */
  private async processText(file: File, onProgress: (progress: ProcessingProgress) => void): Promise<ProcessedFileResult> {
    try {
      onProgress({
        stage: 'processing',
        progress: 20,
        message: 'Reading text file...'
      });

      const textContent = await this.readTextFile(file);

      onProgress({
        stage: 'processing',
        progress: 40,
        message: 'Sending text to Gemini for enhancement...'
      });

      const prompt = `Analyze and enhance this text content, converting it into a well-structured Markdown file.

Please:
1. Improve the structure and formatting
2. Add appropriate headings and subheadings
3. Organize the content logically
4. Enhance readability while preserving the original meaning
5. Generate a descriptive title based on the content
6. Create a concise summary (2-3 sentences)
7. Extract 5-10 relevant tags/keywords

Original content:
${textContent}

Return the result in this JSON format:
{
  "title": "Document Title",
  "content": "# Document Title\n\n[Enhanced markdown content here]",
  "summary": "Brief summary of the document",
  "tags": ["tag1", "tag2", "tag3"]
}`;

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      onProgress({
        stage: 'analyzing',
        progress: 80,
        message: 'Processing Gemini response...'
      });

      // Parse the JSON response
      const parsedResult = this.parseGeminiJsonResponse(text);

      return {
        success: true,
        content: parsedResult.content,
        title: parsedResult.title,
        summary: parsedResult.summary,
        tags: parsedResult.tags,
        fileType: 'text'
      };

    } catch (error) {
      console.error('Text processing error:', error);
      return {
        success: false,
        error: `Text processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Read text file content
   */
  private readTextFile(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        resolve(content);
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  }

  /**
   * Main processing method that routes files to appropriate handlers
   */
  async processFile(
    file: File,
    onProgress: (progress: ProcessingProgress) => void
  ): Promise<ProcessedFileResult> {
    try {
      onProgress({
        stage: 'detecting',
        progress: 10,
        message: 'Detecting file type...'
      });

      const fileType = this.detectFileType(file);
      console.log(`AIProcessingService: Detected file type: ${fileType}`);

      onProgress({
        stage: 'processing',
        progress: 15,
        message: `Processing ${fileType} file with Gemini AI...`
      });

      let result: ProcessedFileResult;

      switch (fileType) {
        case 'pdf':
          result = await this.processPDF(file, onProgress);
          break;
        case 'image':
          result = await this.processImage(file, onProgress);
          break;
        case 'text':
          result = await this.processText(file, onProgress);
          break;
        default:
          return {
            success: false,
            error: `Unsupported file type: ${fileType}. Supported types: PDF, Images (JPG, PNG, WebP), Text files (TXT, MD)`
          };
      }

      if (result.success) {
        onProgress({
          stage: 'completed',
          progress: 100,
          message: 'File processed successfully!'
        });
      }

      return result;

    } catch (error) {
      console.error('AIProcessingService: Error processing file:', error);
      return {
        success: false,
        error: `Processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Generate embeddings for processed content
   */
  async generateEmbeddings(content: string): Promise<number[]> {
    try {
      // For now, we'll use a simple text embedding approach
      // In the future, we can integrate with Google's embedding API
      const embeddingModel = this.genAI.getGenerativeModel({ model: "text-embedding-004" });

      const result = await embeddingModel.embedContent(content);
      return result.embedding.values;
    } catch (error) {
      console.error('Embedding generation error:', error);
      // Return a placeholder embedding for now
      return new Array(1536).fill(0);
    }
  }
}
