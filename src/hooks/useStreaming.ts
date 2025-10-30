import { useCallback, useEffect, useRef, useState } from 'react';

interface StreamingState {
  isStreaming: boolean;
  content: string;
  progress: number;
  error: string | null;
}

interface UseStreamingOptions {
  onComplete?: (finalContent: string) => void;
  onError?: (error: Error) => void;
  onProgress?: (progress: number) => void;
  autoScroll?: boolean;
  scrollRef?: React.RefObject<HTMLElement>;
}

export const useStreaming = (options: UseStreamingOptions = {}) => {
  const [state, setState] = useState<StreamingState>({
    isStreaming: false,
    content: '',
    progress: 0,
    error: null
  });

  const abortControllerRef = useRef<AbortController | null>(null);

  const startStreaming = useCallback(async (
    streamFunction: (
      onChunk: (chunk: string) => void,
      onComplete: (finalContent: string) => void,
      onError: (error: Error) => void,
      onProgress: (progress: number) => void
    ) => Promise<void>
  ) => {
    // Cancel any existing stream
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Create new abort controller
    abortControllerRef.current = new AbortController();

    setState({
      isStreaming: true,
      content: '',
      progress: 0,
      error: null
    });

    try {
      await streamFunction(
        // onChunk
        (chunk: string) => {
          setState(prev => ({
            ...prev,
            content: prev.content + chunk
          }));
        },
        // onComplete
        (finalContent: string) => {
          setState(prev => ({
            ...prev,
            isStreaming: false,
            content: finalContent,
            progress: 100
          }));
          options.onComplete?.(finalContent);
        },
        // onError
        (error: Error) => {
          setState(prev => ({
            ...prev,
            isStreaming: false,
            error: error.message
          }));
          options.onError?.(error);
        },
        // onProgress
        (progress: number) => {
          setState(prev => ({
            ...prev,
            progress
          }));
          options.onProgress?.(progress);
        }
      );
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        // Stream was cancelled, don't update state
        return;
      }

      setState(prev => ({
        ...prev,
        isStreaming: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      }));
      options.onError?.(error as Error);
    }
  }, [options]);

  const stopStreaming = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setState(prev => ({
      ...prev,
      isStreaming: false
    }));
  }, []);

  const reset = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setState({
      isStreaming: false,
      content: '',
      progress: 0,
      error: null
    });
  }, []);

  const clearError = useCallback(() => {
    setState(prev => ({
      ...prev,
      error: null
    }));
  }, []);

  // Auto-scroll effect
  useEffect(() => {
    if (options.autoScroll && options.scrollRef?.current && state.isStreaming) {
      const element = options.scrollRef.current;
      element.scrollTop = element.scrollHeight;
    }
  }, [state.content, state.isStreaming, options.autoScroll, options.scrollRef]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  return {
    ...state,
    startStreaming,
    stopStreaming,
    reset,
    clearError
  };
};

// Specialized hook for AI content streaming
export const useAIStreaming = (options: UseStreamingOptions = {}) => {
  const streaming = useStreaming(options);

  const streamAIResponse = useCallback(async (
    prompt: string,
    model: string = 'gemini-2.5-flash',
    maxTokens: number = 6000
  ) => {
    const { StreamingAIService } = await import('../services/StreamingAIService');

    await streaming.startStreaming(async (onChunk, onComplete, onError, onProgress) => {
      await StreamingAIService.streamGenerateContent(
        prompt,
        onChunk,
        onComplete,
        onError,
        model,
        0.7,
        maxTokens
      );
    });
  }, [streaming]);

  return {
    ...streaming,
    streamAIResponse
  };
};

// Specialized hook for chunk generation streaming
export const useChunkStreaming = (options: UseStreamingOptions = {}) => {
  const streaming = useStreaming(options);

  const streamChunkGeneration = useCallback(async (
    knowledgeFileId: string,
    forceRegenerate: boolean = false
  ) => {
    const { ChunkGenerationService } = await import('../services/ChunkGenerationService');

    await streaming.startStreaming(async (onChunk, onComplete, onError, onProgress) => {
      const chunks: any[] = [];

      await ChunkGenerationService.streamChunkGeneration(
        knowledgeFileId,
        (status, progress) => onProgress(progress),
        (chunk, index, total) => {
          chunks.push(chunk);
          onChunk(`Chunk ${index + 1}: ${chunk.metadata?.title || 'Untitled'}\n\n`);
        },
        (allChunks) => {
          onComplete(`Generated ${allChunks.length} chunks successfully.`);
        },
        onError,
        forceRegenerate
      );
    });
  }, [streaming]);

  return {
    ...streaming,
    streamChunkGeneration
  };
};
