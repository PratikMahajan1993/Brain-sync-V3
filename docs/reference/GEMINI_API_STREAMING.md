# Gemini API Streaming Reference

## Package: @google/generative-ai

### Streaming Content Generation

#### Basic Usage

```typescript
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

// Streaming generation
const result = await model.generateContentStream({
  contents: [{ role: 'user', parts: [{ text: prompt }] }],
  generationConfig: {
    temperature: 0.7,
    maxOutputTokens: 6000,
  },
});

// Iterate over chunks
for await (const chunk of result.stream) {
  const chunkText = chunk.text();
  console.log(chunkText);
}
```

#### Key Points

1. **Stream Interface**: `generateContentStream()` returns a promise that resolves to an object with a `stream` property
2. **Async Iteration**: Use `for await...of` to iterate over chunks
3. **Chunk Text**: Call `.text()` on each chunk to get the string content
4. **Error Handling**: Wrap in try-catch to handle API errors

#### Generation Config Options

```typescript
interface GenerationConfig {
  temperature?: number;        // 0.0 to 1.0 (default: 0.9)
  maxOutputTokens?: number;    // Max tokens to generate
  topK?: number;               // Top-k sampling
  topP?: number;               // Top-p (nucleus) sampling
  candidateCount?: number;     // Number of candidates to generate
  stopSequences?: string[];    // Sequences that stop generation
}
```

#### Content Structure

```typescript
interface Content {
  role: 'user' | 'model';
  parts: Part[];
}

interface Part {
  text?: string;
  inlineData?: { mimeType: string; data: string };
  functionCall?: FunctionCall;
  functionResponse?: FunctionResponse;
}
```

#### Error Handling

```typescript
try {
  const result = await model.generateContentStream(request);

  for await (const chunk of result.stream) {
    const text = chunk.text();
    // Process chunk
  }
} catch (error) {
  if (error.message?.includes('API key')) {
    console.error('Invalid API key');
  } else if (error.message?.includes('quota')) {
    console.error('Quota exceeded');
  } else {
    console.error('Generation error:', error);
  }
}
```

#### Best Practices

1. **Always await the stream**: Don't forget to use `await` with `for...of`
2. **Handle partial chunks**: Text may arrive in small increments
3. **Accumulate text**: Keep a running total of generated text
4. **Timeout handling**: Implement timeouts for long-running streams
5. **Cleanup**: Ensure streams are properly closed on component unmount

#### Common Patterns

**Accumulating Text**:
```typescript
let fullText = '';
for await (const chunk of result.stream) {
  const chunkText = chunk.text();
  fullText += chunkText;
  onChunk(chunkText, fullText);
}
onComplete(fullText);
```

**With React State**:
```typescript
const [streamedText, setStreamedText] = useState('');

const streamContent = async () => {
  const result = await model.generateContentStream(request);

  for await (const chunk of result.stream) {
    setStreamedText(prev => prev + chunk.text());
  }
};
```

**Cancellation**:
```typescript
const abortController = new AbortController();

try {
  const result = await model.generateContentStream({
    contents,
    generationConfig,
  });

  for await (const chunk of result.stream) {
    if (abortController.signal.aborted) break;
    processChunk(chunk.text());
  }
} catch (error) {
  if (error.name === 'AbortError') {
    console.log('Stream cancelled');
  }
}
```

## Model Names

- `gemini-2.5-pro` - Most capable model
- `gemini-2.5-flash` - Fast, efficient model (recommended for streaming)
- `gemini-embedding-001` - Embedding model (not for generation)

## Rate Limits

- Free tier: 15 RPM, 1 million TPM
- Paid tier: Higher limits based on plan
- Implement exponential backoff for rate limit errors







