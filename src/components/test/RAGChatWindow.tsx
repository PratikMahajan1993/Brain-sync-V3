import { Loader2 } from 'lucide-react';
import React from 'react';
import { RAGDebugPanel } from './RAGDebugPanel';
import { ChatMessage } from './types';

interface RAGChatWindowProps {
  strategyId: string;
  strategyName: string;
  strategyDescription: string;
  messages: ChatMessage[];
  isLoading: boolean;
}

export const RAGChatWindow: React.FC<RAGChatWindowProps> = ({
  strategyId,
  strategyName,
  strategyDescription,
  messages,
  isLoading
}) => {
  return (
    <div className="flex flex-col h-full border border-gray-200 rounded-lg overflow-hidden bg-white">
      {/* Header */}
      <div className="px-4 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white">
        <h3 className="font-semibold text-lg">{strategyName}</h3>
        <p className="text-sm text-blue-100">{strategyDescription}</p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] rounded-lg px-4 py-2 ${message.role === 'user'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-800'
                }`}
            >
              <p className="text-sm whitespace-pre-wrap">{message.content}</p>
              <span className="text-xs opacity-70 mt-1 block">
                {message.timestamp.toLocaleTimeString()}
              </span>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-gray-100 rounded-lg px-4 py-2 flex items-center space-x-2">
              <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
              <span className="text-sm text-gray-600">Generating response...</span>
            </div>
          </div>
        )}

        {messages.length === 0 && !isLoading && (
          <div className="flex items-center justify-center h-full text-gray-400">
            <p className="text-sm">No messages yet</p>
          </div>
        )}
      </div>

      {/* Debug Panel */}
      <RAGDebugPanel strategyId={strategyId} />
    </div>
  );
};

