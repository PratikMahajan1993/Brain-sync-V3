import { useCallback, useState } from 'react';

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
}

interface WorkspaceState {
  conversationId: string | null;
  messages: Message[];
  composing: string;
  suggestions: string[];
  loading: boolean;
}

export function useWorkspaceV2() {
  const [state, setState] = useState<WorkspaceState>({
    conversationId: null,
    messages: [],
    composing: '',
    suggestions: [],
    loading: false,
  });

  const setConversationId = useCallback((id: string | null) => {
    setState(prev => ({ ...prev, conversationId: id }));
  }, []);

  const setMessages = useCallback((messages: Message[]) => {
    setState(prev => ({ ...prev, messages }));
  }, []);

  const addMessage = useCallback((message: Message) => {
    setState(prev => ({ ...prev, messages: [...prev.messages, message] }));
  }, []);

  const setComposing = useCallback((text: string) => {
    setState(prev => ({ ...prev, composing: text }));
  }, []);

  const setSuggestions = useCallback((suggestions: string[]) => {
    setState(prev => ({ ...prev, suggestions }));
  }, []);

  const setLoading = useCallback((loading: boolean) => {
    setState(prev => ({ ...prev, loading }));
  }, []);

  // Placeholder: send message with streaming
  const sendMessage = useCallback(async (content: string) => {
    setLoading(true);
    // TODO: wire to shared SynapseService/MessageService with streaming buffer
    addMessage({ id: Date.now().toString(), role: 'user', content, timestamp: new Date().toISOString() });
    setComposing('');
    setLoading(false);
  }, [setLoading, addMessage, setComposing]);

  return {
    ...state,
    setConversationId,
    setMessages,
    addMessage,
    setComposing,
    setSuggestions,
    sendMessage,
  };
}

