import { AtSign, Bot } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { AgentService } from '../../services/AgentService';
import { supabase } from '../../services/supabase';
import type { Agent } from '../../types/agent';

interface MentionSystemProps {
  message: string;
  onMessageChange: (message: string) => void;
  onSendMessage: (message: string, mentionedAgent?: Agent) => void;
  projectId: string;
  currentAgentId?: string;
}

interface MentionSuggestion {
  agent: Agent;
  match: string;
  startIndex: number;
  endIndex: number;
}

export const MentionSystem: React.FC<MentionSystemProps> = ({
  message,
  onMessageChange,
  onSendMessage,
  projectId,
  currentAgentId
}) => {
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState<MentionSuggestion[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [mentionStart, setMentionStart] = useState(-1);
  const [availableAgents, setAvailableAgents] = useState<Agent[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Load available agents
  useEffect(() => {
    const loadAgents = async () => {
      try {
        const agents = await AgentService.getAgents(projectId);
        // Filter out current agent if specified
        const filteredAgents = currentAgentId
          ? agents.filter(agent => agent.id !== currentAgentId)
          : agents;
        setAvailableAgents(filteredAgents);
      } catch (error) {
        console.error('Error loading agents:', error);
      }
    };

    loadAgents();
  }, [projectId, currentAgentId]);

  // Handle text input changes
  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    const cursorPosition = e.target.selectionStart;

    onMessageChange(value);

    // Check for @ mentions
    const mentionMatch = value.substring(0, cursorPosition).match(/@(\w*)$/);

    if (mentionMatch) {
      const startIndex = cursorPosition - mentionMatch[0].length;
      const query = mentionMatch[1].toLowerCase();

      setMentionStart(startIndex);

      // Filter agents based on query
      const filteredSuggestions = availableAgents
        .filter(agent =>
          agent.name.toLowerCase().includes(query) ||
          agent.description.toLowerCase().includes(query)
        )
        .map(agent => ({
          agent,
          match: agent.name,
          startIndex,
          endIndex: cursorPosition
        }));

      setSuggestions(filteredSuggestions);
      setShowSuggestions(filteredSuggestions.length > 0);
      setSelectedIndex(0);
    } else {
      setShowSuggestions(false);
      setSuggestions([]);
    }
  };

  // Handle key events
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!showSuggestions) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSendMessage();
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev =>
          prev < suggestions.length - 1 ? prev + 1 : 0
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev =>
          prev > 0 ? prev - 1 : suggestions.length - 1
        );
        break;
      case 'Enter':
        e.preventDefault();
        if (suggestions[selectedIndex]) {
          insertMention(suggestions[selectedIndex]);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setShowSuggestions(false);
        break;
      case 'Tab':
        e.preventDefault();
        if (suggestions[selectedIndex]) {
          insertMention(suggestions[selectedIndex]);
        }
        break;
    }
  };

  // Insert mention into text
  const insertMention = (suggestion: MentionSuggestion) => {
    const beforeMention = message.substring(0, mentionStart);
    const afterMention = message.substring(suggestion.endIndex);
    const newMessage = `${beforeMention}@${suggestion.agent.name}${afterMention}`;

    onMessageChange(newMessage);
    setShowSuggestions(false);

    // Focus back to textarea
    setTimeout(() => {
      if (textareaRef.current) {
        const newCursorPosition = beforeMention.length + suggestion.agent.name.length + 1;
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(newCursorPosition, newCursorPosition);
      }
    }, 0);
  };

  // Handle send message
  const handleSendMessage = () => {
    if (!message.trim()) return;

    // Check for mentions in the message
    const mentionRegex = /@(\w+)/g;
    const mentions = [];
    let match;

    while ((match = mentionRegex.exec(message)) !== null) {
      const mentionedAgent = availableAgents.find(agent =>
        agent.name.toLowerCase() === match[1].toLowerCase()
      );
      if (mentionedAgent) {
        mentions.push(mentionedAgent);
      }
    }

    // If there's a mention, send to the first mentioned agent
    const mentionedAgent = mentions.length > 0 ? mentions[0] : undefined;

    onSendMessage(message, mentionedAgent);
  };

  // Handle cross-agent communication
  const handleCrossAgentCall = async (mentionedAgent: Agent, userMessage: string) => {
    try {
      console.log(`Cross-agent call: ${mentionedAgent.name}`);

      // Parse the mention from the message
      const { data: parseResult, error: parseError } = await supabase
        .rpc('parse_mention_from_message' as any, {
          project_id_param: projectId,
          message_content: userMessage
        });

      if (parseError) {
        console.error('Error parsing mention:', parseError);
        return;
      }

      if (parseResult && parseResult.length > 0) {
        const mentionData = parseResult[0];

        // Create cross-agent request
        const { data: requestResult, error: requestError } = await supabase
          .rpc('create_cross_agent_request' as any, {
            project_id_param: projectId,
            requesting_agent_id_param: currentAgentId,
            target_agent_id_param: mentionedAgent.id,
            request_content_param: userMessage,
            request_type_param: 'information_request',
            priority_param: 'normal'
          });

        if (requestError) {
          console.error('Error creating cross-agent request:', requestError);
          return;
        }

        console.log('Cross-agent request created:', requestResult);

        // TODO: Implement actual agent-to-agent communication
        // For now, we'll simulate a response
        return {
          success: true,
          response: `@${mentionedAgent.name} has been notified of your request. They will respond shortly.`,
          requestId: requestResult
        };
      }
    } catch (error) {
      console.error('Error in cross-agent call:', error);
      return {
        success: false,
        error: 'Failed to process cross-agent request'
      };
    }
  };

  return (
    <div className="relative">
      {/* Message Input */}
      <div className="relative">
        <textarea
          ref={textareaRef}
          value={message}
          onChange={handleTextChange}
          onKeyDown={handleKeyDown}
          placeholder="Type your message... Use @ to mention other agents"
          className="w-full p-3 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          rows={3}
        />

        {/* Send Button */}
        <button
          onClick={handleSendMessage}
          disabled={!message.trim()}
          className="absolute bottom-2 right-2 p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <AtSign size={16} />
        </button>
      </div>

      {/* Mention Suggestions */}
      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-48 overflow-y-auto">
          {suggestions.map((suggestion, index) => (
            <div
              key={suggestion.agent.id}
              className={`p-3 cursor-pointer border-b border-gray-100 last:border-b-0 ${index === selectedIndex ? 'bg-blue-50' : 'hover:bg-gray-50'
                }`}
              onClick={() => insertMention(suggestion)}
            >
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <Bot size={16} className="text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2">
                    <span className="font-medium text-gray-900">
                      @{suggestion.agent.name}
                    </span>
                    <span className="text-xs text-gray-500">
                      {suggestion.agent.provider}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 truncate">
                    {suggestion.agent.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Mention Help Text */}
      {message.includes('@') && !showSuggestions && (
        <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded text-sm text-blue-700">
          <div className="flex items-center space-x-2">
            <AtSign size={14} />
            <span>Type agent name after @ to mention them</span>
          </div>
        </div>
      )}
    </div>
  );
};
