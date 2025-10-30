import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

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

  // Actions
  setConversationId: (id: string | null) => void;
  setMessages: (messages: Message[]) => void;
  addMessage: (message: Message) => void;
  setComposing: (text: string) => void;
  setSuggestions: (suggestions: string[]) => void;
  sendMessage: (content: string) => Promise<void>;
  clearMessages: () => void;
}

export const useWorkspaceStore = create<WorkspaceState>()(
  devtools(
    (set, get) => ({
      conversationId: null,
      messages: [],
      composing: '',
      suggestions: [],
      loading: false,

      setConversationId: (id) =>
        set({ conversationId: id }, false, 'workspace/setConversationId'),

      setMessages: (messages) =>
        set({ messages }, false, 'workspace/setMessages'),

      addMessage: (message) =>
        set({ messages: [...get().messages, message] }, false, 'workspace/addMessage'),

      setComposing: (text) =>
        set({ composing: text }, false, 'workspace/setComposing'),

      setSuggestions: (suggestions) =>
        set({ suggestions }, false, 'workspace/setSuggestions'),

      sendMessage: async (content) => {
        set({ loading: true }, false, 'workspace/sendMessage/start');

        try {
          // TODO: Wire to shared SynapseService/MessageService with streaming buffer
          // For now, just add a user message
          const userMessage: Message = {
            id: Date.now().toString(),
            role: 'user',
            content,
            timestamp: new Date().toISOString(),
          };

          get().addMessage(userMessage);
          set({ composing: '', loading: false }, false, 'workspace/sendMessage/success');
        } catch (err) {
          console.error('Failed to send message:', err);
          set({ loading: false }, false, 'workspace/sendMessage/error');
        }
      },

      clearMessages: () =>
        set({ messages: [], composing: '', suggestions: [] }, false, 'workspace/clearMessages'),
    }),
    { name: 'WorkspaceStore' }
  )
);

