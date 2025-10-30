import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { SynapseChatMessage } from '../../../types/synapse-knowledge-chat';

interface Props {
  message: SynapseChatMessage;
}

export const ChatMessage: React.FC<Props> = ({ message }) => {
  const isUser = message.role === 'user';
  const isAssistant = message.role === 'assistant';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}>
      <div className={`max-w-[80%] rounded-lg px-4 py-3 ${isUser
        ? 'bg-blue-600 text-white'
        : isAssistant
          ? 'bg-gray-100 text-gray-900'
          : 'bg-yellow-50 text-yellow-900'
        }`}>
        <div className="flex items-start space-x-2">
          <div className="flex-1">
            {message.functionCall && (
              <div className="mb-2 text-xs opacity-75 font-mono border-b border-gray-300 pb-1">
                Function: {message.functionCall.name}
              </div>
            )}
            <div className="prose prose-sm max-w-none">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {message.content}
              </ReactMarkdown>
            </div>
            <div className="mt-1 text-xs opacity-75">
              {new Date(message.timestamp).toLocaleTimeString()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};


