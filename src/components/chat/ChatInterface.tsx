import { Trash2 } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useAuth } from '../../contexts/AuthContext';
import { useProject } from '../../contexts/ProjectContext';
import { AICallService } from '../../services/AICallService';
import { AgentService } from '../../services/AgentService';
import { ConversationService } from '../../services/ConversationService';
import { MessageService } from '../../services/MessageService';
import type { AgentResponse, AIAgent, SelectedAgent } from '../../types/agent';
import { AgentSelector } from '../agents/AgentSelector';
import { MentionSystem } from './MentionSystem';

interface ChatMessage {
  id: string;
  sender_id: string;
  sender_type: 'user' | 'ai_specialist';
  sender_name: string;
  content: string;
  timestamp: string | null;
  ai_specialist_id?: string;
  isStreaming?: boolean;
}

interface ChatInterfaceProps {
  userPermissions: {
    canChatWithAI: boolean;
    permissions: {
      ai_specialists: 'manage' | 'chat' | 'view' | 'none';
      chat: 'full' | 'team' | 'none';
    };
  };
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({ userPermissions }) => {
  const { currentProject } = useProject();
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [selectedAgent, setSelectedAgent] = useState<SelectedAgent | null>(null);
  const [agents, setAgents] = useState<AIAgent[]>([]);
  const [currentConversation, setCurrentConversation] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Check if user can chat
  const canChat = userPermissions.canChatWithAI && userPermissions.permissions.chat !== 'none';

  useEffect(() => {
    if (currentProject && canChat) {
      loadAgents();
    }
  }, [currentProject, canChat]);

  // Load messages when selected agent changes
  useEffect(() => {
    if (selectedAgent && currentProject) {
      loadMessages();
    }
  }, [selectedAgent, currentProject]);

  const loadMessages = async () => {
    if (!currentProject || !selectedAgent) {
      console.log('loadMessages: Missing project or agent', { currentProject: !!currentProject, selectedAgent: !!selectedAgent });
      setMessages([]);
      return;
    }

    try {
      console.log('loadMessages: Getting/creating conversation for', { projectId: currentProject.id, agentId: selectedAgent.id });

      // Get or create conversation for the selected agent
      const conversation = await ConversationService.getOrCreateConversation(
        currentProject.id,
        selectedAgent.id,
        `Conversation with ${selectedAgent.name}`
      );

      console.log('loadMessages: Conversation created/retrieved:', conversation);
      setCurrentConversation(conversation.id);

      // Load messages for this conversation
      const conversationMessages = await MessageService.getConversationMessages(conversation.id);

      // Convert to ChatMessage format
      const chatMessages: ChatMessage[] = conversationMessages.map(msg => ({
        id: msg.id,
        sender_id: msg.sender_id || '',
        sender_type: msg.message_type === 'user' ? 'user' : 'ai_specialist',
        sender_name: msg.message_type === 'user' ? 'You' : selectedAgent.name,
        content: msg.content,
        timestamp: msg.created_at || new Date().toISOString(),
        ai_specialist_id: msg.specialist_id || undefined
      }));

      setMessages(chatMessages);
    } catch (error) {
      console.error('Error loading messages:', error);
      setError('Failed to load conversation history');
    }
  };

  const loadAgents = async () => {
    if (!currentProject) return;

    try {
      setError(null);
      const agentList = await AgentService.getAgents(currentProject.id, { status: 'active' });
      setAgents(agentList);

      // Auto-select first agent if none selected
      if (agentList.length > 0 && !selectedAgent) {
        const firstAgent = agentList[0];
        console.log('Auto-selecting first agent:', firstAgent);
        setSelectedAgent({
          id: firstAgent.id,
          name: firstAgent.name,
          description: firstAgent.description || '',
          avatar_url: firstAgent.avatar_url || undefined,
          capabilities: firstAgent.capabilities || [],
          system_prompt: firstAgent.system_prompt || ''
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load agents');
    }
  };

  const handleSendMessage = async (message: string, mentionedAgent?: any) => {
    if (!message.trim() || !canChat || !selectedAgent || !currentConversation) {
      console.log('Send message blocked:', {
        hasMessage: !!message.trim(),
        canChat,
        selectedAgent,
        currentConversation
      });

      // If conversation is missing, try to load messages again
      if (!currentConversation && selectedAgent && currentProject) {
        console.log('Conversation missing, attempting to reload...');
        await loadMessages();
      }
      return;
    }

    console.log('Sending message:', {
      message,
      selectedAgent,
      currentConversation,
      mentionedAgent
    });

    try {
      setIsLoading(true);
      setError(null);

      // Create user message in database
      const userMessage = await MessageService.createUserMessage(
        currentConversation,
        message,
        user?.id || '',
        { timestamp: new Date().toISOString() }
      );

      // Add to local state
      const chatUserMessage: ChatMessage = {
        id: userMessage.id,
        sender_id: userMessage.sender_id || '',
        sender_type: 'user',
        sender_name: 'You',
        content: userMessage.content,
        timestamp: userMessage.created_at || new Date().toISOString()
      };

      setMessages(prev => [...prev, chatUserMessage]);
      setNewMessage('');

      // Find the full agent object
      const agent = agents.find(a => a.id === selectedAgent.id);
      if (!agent) {
        throw new Error('Selected agent not found');
      }

      // Prepare conversation context
      const context = {
        project_id: currentProject?.id || '',
        agent_id: selectedAgent.id,
        user_id: user?.id || '',
        conversation_id: currentConversation,
        conversation_history: messages.map(msg => ({
          role: msg.sender_type === 'user' ? 'user' as const : 'assistant' as const,
          content: msg.content,
          timestamp: msg.timestamp || new Date().toISOString()
        })),
        project_context: {
          mission_statement: currentProject?.description || '',
          high_level_goals: [],
          recent_activities: []
        }
      };

      // Create a placeholder AI message for streaming
      const streamingMessageId = Date.now().toString();
      const streamingMessage: ChatMessage = {
        id: streamingMessageId,
        sender_id: selectedAgent.id,
        sender_type: 'ai_specialist',
        sender_name: selectedAgent.name,
        content: '',
        timestamp: new Date().toISOString(),
        ai_specialist_id: selectedAgent.id,
        isStreaming: true
      };

      setMessages(prev => [...prev, streamingMessage]);

      // Call the AI agent with streaming
      console.log('Calling AI agent with streaming:', { agent, message, context });
      const response: AgentResponse = await AICallService.callAgentStreaming(
        agent,
        message,
        context,
        (chunk) => {
          // Update streaming message with chunk
          setMessages(prev => prev.map(msg =>
            msg.id === streamingMessageId
              ? { ...msg, content: msg.content + chunk }
              : msg
          ));
        }
      );

      console.log('AI response received:', response);

      // Update the streaming message with final content
      setMessages(prev => prev.map(msg =>
        msg.id === streamingMessageId
          ? {
            ...msg,
            content: response.content,
            isStreaming: false
          }
          : msg
      ));

      // Save AI message to database
      await MessageService.createAIMessage(
        currentConversation,
        response.content,
        selectedAgent.id,
        { timestamp: new Date().toISOString() }
      );

      console.log('Message sent successfully');

    } catch (err) {
      console.error('Error sending message:', err);
      setError(err instanceof Error ? err.message : 'Failed to send message');

      // Remove the streaming message on error
      setMessages(prev => prev.filter(msg => msg.id !== streamingMessageId));
    } finally {
      setIsLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !canChat || !selectedAgent || !currentConversation) {
      console.log('Send message blocked:', {
        hasMessage: !!newMessage.trim(),
        canChat,
        selectedAgent,
        currentConversation
      });

      // If conversation is missing, try to load messages again
      if (!currentConversation && selectedAgent && currentProject) {
        console.log('Conversation missing, attempting to reload...');
        await loadMessages();
      }
      return;
    }

    console.log('Sending message:', {
      message: newMessage,
      selectedAgent,
      currentConversation
    });

    try {
      setIsLoading(true);
      setError(null);

      // Create user message in database
      const userMessage = await MessageService.createUserMessage(
        currentConversation,
        newMessage,
        user?.id || '',
        { timestamp: new Date().toISOString() }
      );

      // Add to local state
      const chatUserMessage: ChatMessage = {
        id: userMessage.id,
        sender_id: userMessage.sender_id || '',
        sender_type: 'user',
        sender_name: 'You',
        content: userMessage.content,
        timestamp: userMessage.created_at || new Date().toISOString()
      };

      setMessages(prev => [...prev, chatUserMessage]);
      const currentMessage = newMessage;
      setNewMessage('');

      // Find the full agent object
      const agent = agents.find(a => a.id === selectedAgent.id);
      if (!agent) {
        throw new Error('Selected agent not found');
      }

      // Prepare conversation context
      const context = {
        project_id: currentProject?.id || '',
        agent_id: selectedAgent.id,
        user_id: user?.id || '',
        conversation_id: currentConversation,
        conversation_history: messages.map(msg => ({
          role: msg.sender_type === 'user' ? 'user' as const : 'assistant' as const,
          content: msg.content,
          timestamp: msg.timestamp || new Date().toISOString()
        })),
        project_context: {
          mission_statement: currentProject?.description || '',
          high_level_goals: [],
          recent_activities: []
        }
      };

      // Create a placeholder AI message for streaming
      const streamingMessageId = Date.now().toString();
      const streamingMessage: ChatMessage = {
        id: streamingMessageId,
        sender_id: selectedAgent.id,
        sender_type: 'ai_specialist',
        sender_name: selectedAgent.name,
        content: '',
        timestamp: new Date().toISOString(),
        ai_specialist_id: selectedAgent.id,
        isStreaming: true
      };

      setMessages(prev => [...prev, streamingMessage]);

      // Call the AI agent with streaming
      console.log('Calling AI agent with streaming:', { agent, currentMessage, context });
      const response: AgentResponse = await AICallService.callAgentStreaming(
        agent,
        currentMessage,
        context,
        (chunk: string) => {
          console.log('Received chunk:', chunk);
          // Update the streaming message with new content
          setMessages(prev => prev.map(msg =>
            msg.id === streamingMessageId
              ? { ...msg, content: msg.content + chunk }
              : msg
          ));
        }
      );
      console.log('AI response received:', response);

      // Update the streaming message with final content and remove streaming state
      setMessages(prev => {
        const updated = prev.map(msg =>
          msg.id === streamingMessageId
            ? { ...msg, content: response.content, isStreaming: false }
            : msg
        );
        console.log('Updated messages after AI response:', updated);
        return updated;
      });

      // Create AI message in database
      const aiMessage = await MessageService.createAIMessage(
        currentConversation,
        response.content,
        selectedAgent.id,
        [], // context_sources - will be implemented later
        [], // cross_agent_references - will be implemented later
        [], // knowledge_references - will be implemented later
        {
          timestamp: response.timestamp,
          response_time: response.metadata?.response_time || 0
        }
      );

      // Update the local message with the database ID
      setMessages(prev => prev.map(msg =>
        msg.id === streamingMessageId
          ? { ...msg, id: aiMessage.id }
          : msg
      ));
    } catch (err) {
      console.error('Error sending message:', err);
      setError(err instanceof Error ? err.message : 'Failed to send message');

      // Add error message to chat
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender_id: 'system',
        sender_type: 'ai_specialist',
        sender_name: 'System',
        content: `Sorry, I encountered an error: ${err instanceof Error ? err.message : 'Unknown error'}. Please try again.`,
        timestamp: new Date().toISOString(),
        ai_specialist_id: selectedAgent.id
      };

      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const deleteConversation = async () => {
    if (!currentConversation) return;

    try {
      setIsLoading(true);
      setError(null);

      // Delete all messages in the conversation
      await MessageService.deleteConversationMessages(currentConversation);

      // Delete the conversation
      await ConversationService.deleteConversation(currentConversation);

      // Clear local state
      setMessages([]);
      setCurrentConversation(null);
      setShowDeleteConfirm(false);

      console.log('Conversation deleted successfully');
    } catch (error) {
      console.error('Error deleting conversation:', error);
      setError('Failed to delete conversation');
    } finally {
      setIsLoading(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  if (!canChat) {
    return (
      <div className="flex items-center justify-center h-64 bg-gray-50 rounded-lg">
        <div className="text-center">
          <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          <p className="text-gray-500">Chat access is not available for your role</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full max-h-[calc(100vh-200px)] bg-white rounded-lg border border-gray-200">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 bg-gray-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <h3 className="text-lg font-semibold text-gray-900">AI Chat</h3>
            {currentConversation && messages.length > 0 && (
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                title="Delete conversation"
              >
                <Trash2 size={16} />
              </button>
            )}
            {/* Debug info */}
            {process.env.NODE_ENV === 'development' && (
              <div className="text-xs text-gray-500">
                Conv: {currentConversation ? 'Yes' : 'No'}, Msgs: {messages.length}
              </div>
            )}
          </div>
          <div className="flex items-center space-x-2 flex-1">
            <label className="text-sm text-gray-600 flex-shrink-0">AI Agent:</label>
            <AgentSelector
              projectId={currentProject?.id || ''}
              selectedAgent={selectedAgent}
              onAgentSelect={setSelectedAgent}
              className="flex-1 min-w-48"
            />
          </div>
        </div>
        {selectedAgent && (
          <p className="text-sm text-gray-600 mt-1">
            {selectedAgent.description}
          </p>
        )}
        {error && (
          <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-sm text-red-600">
            {error}
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.sender_type === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${message.sender_type === 'user'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-900'
                }`}
            >
              <div className="flex items-center space-x-2 mb-1">
                <span className={`text-xs font-medium opacity-75 ${message.sender_type === 'user' ? 'text-white' : 'text-gray-600'}`}>
                  {message.sender_name}
                </span>
                <span className={`text-xs opacity-75 ${message.sender_type === 'user' ? 'text-white' : 'text-gray-500'}`}>
                  {message.timestamp ? new Date(message.timestamp).toLocaleTimeString() : 'Unknown time'}
                </span>
              </div>
              <div className={`text-sm text-left ${message.sender_type === 'user' ? 'text-white' : 'text-gray-900'}`}>
                {message.sender_type === 'ai_specialist' ? (
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      p: ({ children }) => <p className="mb-2 last:mb-0 text-left">{children}</p>,
                      code: ({ children, className }) => {
                        const isInline = !className?.includes('language-');
                        return isInline ? (
                          <code className="bg-gray-100 px-1 py-0.5 rounded text-sm font-mono text-left">{children}</code>
                        ) : (
                          <pre className="bg-gray-100 p-3 rounded-md overflow-x-auto my-2 text-left">
                            <code className="text-sm font-mono">{children}</code>
                          </pre>
                        );
                      },
                      ul: ({ children }) => <ul className="list-disc list-inside mb-2 space-y-1 text-left">{children}</ul>,
                      ol: ({ children }) => <ol className="list-decimal list-inside mb-2 space-y-1 text-left">{children}</ol>,
                      li: ({ children }) => <li className="ml-2 text-left">{children}</li>,
                      h1: ({ children }) => <h1 className="text-lg font-bold mb-2 text-left">{children}</h1>,
                      h2: ({ children }) => <h2 className="text-base font-bold mb-2 text-left">{children}</h2>,
                      h3: ({ children }) => <h3 className="text-sm font-bold mb-1 text-left">{children}</h3>,
                      blockquote: ({ children }) => <blockquote className="border-l-4 border-gray-300 pl-4 italic my-2 text-left">{children}</blockquote>,
                      strong: ({ children }) => <strong className="font-semibold text-left">{children}</strong>,
                      em: ({ children }) => <em className="italic text-left">{children}</em>
                    }}
                  >
                    {message.content}
                  </ReactMarkdown>
                ) : (
                  <p className="text-white">{message.content}</p>
                )}
                {message.isStreaming && (
                  <span className="inline-block w-2 h-4 bg-blue-500 animate-pulse ml-1"></span>
                )}
              </div>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-gray-100 text-gray-900 max-w-xs lg:max-w-md px-4 py-2 rounded-lg">
              <div className="flex items-center space-x-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600"></div>
                <span className="text-sm">AI is thinking...</span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-gray-200">
        <MentionSystem
          message={newMessage}
          onMessageChange={setNewMessage}
          onSendMessage={handleSendMessage}
          projectId={currentProject?.id || ''}
          currentAgentId={selectedAgent?.id}
        />
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2 bg-red-100 rounded-full">
                <Trash2 className="w-6 h-6 text-red-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">Delete Conversation</h3>
            </div>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this conversation? This action cannot be undone and will remove all messages in this chat.
            </p>
            <div className="flex space-x-3 justify-end">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                disabled={isLoading}
              >
                Cancel
              </button>
              <button
                onClick={deleteConversation}
                disabled={isLoading}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isLoading ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
