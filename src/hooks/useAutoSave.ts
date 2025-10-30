import { useCallback, useEffect, useMemo, useState } from 'react';

interface UseAutoSaveOptions<T> {
  delay?: number;
  onSave?: (data: T) => Promise<void>;
  onError?: (error: Error) => void;
  enabled?: boolean;
}

interface UseAutoSaveReturn<T> {
  isSaving: boolean;
  lastSaved: Date | null;
  error: Error | null;
  saveNow: () => Promise<void>;
}

// Simple debounce implementation
function debounce<T extends (...args: any[]) => any>(
  func: T,
  delay: number
): T & { cancel: () => void } {
  let timeoutId: NodeJS.Timeout | null = null;

  const debounced = ((...args: Parameters<T>) => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    timeoutId = setTimeout(() => func(...args), delay);
  }) as T & { cancel: () => void };

  debounced.cancel = () => {
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
  };

  return debounced;
}

export function useAutoSave<T>(
  data: T,
  options: UseAutoSaveOptions<T> = {}
): UseAutoSaveReturn<T> {
  const {
    delay = 60000, // Changed from 2000ms (2s) to 60000ms (1 minute)
    onSave,
    onError,
    enabled = true
  } = options;

  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [error, setError] = useState<Error | null>(null);

  const saveFunction = useCallback(async (dataToSave: T) => {
    if (!onSave || !enabled) return;

    try {
      setIsSaving(true);
      setError(null);
      await onSave(dataToSave);
      setLastSaved(new Date());
    } catch (err) {
      const error = err as Error;
      setError(error);
      onError?.(error);
    } finally {
      setIsSaving(false);
    }
  }, [onSave, onError, enabled]);

  const debouncedSave = useMemo(
    () => debounce(saveFunction, delay),
    [saveFunction, delay]
  );

  const saveNow = useCallback(async () => {
    if (!onSave || !enabled) return;

    // Cancel any pending debounced saves
    debouncedSave.cancel();

    // Save immediately
    await saveFunction(data);
  }, [saveFunction, data, onSave, enabled, debouncedSave]);

  useEffect(() => {
    if (enabled && onSave) {
      debouncedSave(data);
    }

    // Cleanup on unmount
    return () => {
      debouncedSave.cancel();
    };
  }, [data, debouncedSave, enabled, onSave]);

  return {
    isSaving,
    lastSaved,
    error,
    saveNow
  };
}

// Hook for tracking unsaved changes
export function useUnsavedChanges<T>(
  data: T,
  originalData: T,
  options: { enabled?: boolean } = {}
): boolean {
  const { enabled = true } = options;

  return useMemo(() => {
    if (!enabled) return false;
    return JSON.stringify(data) !== JSON.stringify(originalData);
  }, [data, originalData, enabled]);
}

// Hook for preventing navigation when there are unsaved changes
export function usePreventNavigation(hasUnsavedChanges: boolean) {
  useEffect(() => {
    if (!hasUnsavedChanges) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = 'You have unsaved changes. Are you sure you want to leave?';
      return 'You have unsaved changes. Are you sure you want to leave?';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [hasUnsavedChanges]);
}
