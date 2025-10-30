/**
 * Streaming Render Buffer - Lag-free token rendering for AI streams
 *
 * Aggregates incoming tokens into batches and applies them via requestAnimationFrame
 * to prevent layout thrashing and ensure smooth UX during rapid streaming.
 */

export interface RenderBufferOptions {
  /** Callback invoked with batched text on each frame */
  onFrame: (text: string) => void;
  /** Callback invoked when stream completes */
  onComplete?: () => void;
  /** Max time between frames (ms); default 50ms */
  frameInterval?: number;
  /** Max tokens per batch; default 30 */
  tokenThreshold?: number;
  /** Enable backpressure during heavy UI work */
  enableBackpressure?: boolean;
}

export interface RenderBuffer {
  /** Push a token to the buffer */
  pushToken: (token: string) => void;
  /** Finalize and flush remaining tokens */
  finalize: () => void;
  /** Cancel and clear buffer */
  cancel: () => void;
}

export function createRenderBuffer(options: RenderBufferOptions): RenderBuffer {
  const {
    onFrame,
    onComplete,
    frameInterval = 50,
    tokenThreshold = 30,
    enableBackpressure = true,
  } = options;

  let buffer: string[] = [];
  let rafId: number | null = null;
  let lastFlush = performance.now();
  let finalized = false;

  const flush = () => {
    if (buffer.length === 0) return;

    const text = buffer.join('');
    buffer = [];
    lastFlush = performance.now();
    onFrame(text);
  };

  const scheduleFlush = () => {
    if (rafId !== null) return; // already scheduled

    rafId = requestAnimationFrame(() => {
      rafId = null;
      const now = performance.now();
      const elapsed = now - lastFlush;

      // Flush if enough time passed or threshold reached
      if (elapsed >= frameInterval || buffer.length >= tokenThreshold) {
        flush();
      }

      // Continue scheduling if buffer not empty and not finalized
      if (buffer.length > 0 && !finalized) {
        scheduleFlush();
      }
    });
  };

  const pushToken = (token: string) => {
    if (finalized) return;

    buffer.push(token);

    // Schedule frame if threshold reached or interval elapsed
    if (buffer.length >= tokenThreshold || performance.now() - lastFlush >= frameInterval) {
      scheduleFlush();
    }
  };

  const finalize = () => {
    if (finalized) return;
    finalized = true;

    // Cancel pending RAF
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }

    // Flush any remaining tokens
    if (buffer.length > 0) {
      flush();
    }

    onComplete?.();
  };

  const cancel = () => {
    finalized = true;
    buffer = [];
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  return { pushToken, finalize, cancel };
}

