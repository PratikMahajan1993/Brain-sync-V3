import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(), // deprecated
    removeListener: vi.fn(), // deprecated
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// Mock ResizeObserver
global.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));

// Mock IntersectionObserver
global.IntersectionObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));

// Mock crypto for UUID generation
Object.defineProperty(global, 'crypto', {
  value: {
    randomUUID: vi.fn(() => 'test-uuid-123'),
    subtle: {
      digest: vi.fn().mockResolvedValue(new ArrayBuffer(32))
    },
    createHash: vi.fn(() => ({
      update: vi.fn().mockReturnThis(),
      digest: vi.fn(() => 'test-hash')
    }))
  }
});

// Mock TextEncoder and TextDecoder
global.TextEncoder = vi.fn().mockImplementation(() => ({
  encode: vi.fn((text: string) => new Uint8Array(Buffer.from(text, 'utf8')))
}));

global.TextDecoder = vi.fn().mockImplementation(() => ({
  decode: vi.fn((bytes: Uint8Array) => Buffer.from(bytes).toString('utf8'))
}));

// Mock ReadableStream for Edge Function tests
global.ReadableStream = vi.fn().mockImplementation(({ start }) => {
  const controller = {
    enqueue: vi.fn(),
    close: vi.fn()
  };
  start(controller);
  return {
    getReader: vi.fn().mockReturnValue({
      read: vi.fn().mockResolvedValue({ done: true, value: undefined }),
      releaseLock: vi.fn()
    })
  };
});

// Mock fetch for API calls with proper Response objects
global.fetch = vi.fn().mockImplementation((url, options) => {
  // Return a proper Response object with ok property
  return Promise.resolve({
    ok: true,
    status: 200,
    statusText: 'OK',
    json: () => Promise.resolve({
      embedding: {
        values: new Array(3072).fill(0.1)
      }
    }),
    text: () => Promise.resolve('mock response'),
    headers: new Map(),
    url: url,
    type: 'basic',
    redirected: false,
    clone: () => ({})
  });
});

// Mock console methods to reduce noise in tests
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

beforeEach(() => {
  console.error = vi.fn();
  console.warn = vi.fn();
});

afterEach(() => {
  console.error = originalConsoleError;
  console.warn = originalConsoleWarn;
  vi.clearAllMocks();
});
