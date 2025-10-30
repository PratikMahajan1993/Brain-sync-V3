/**
 * Agent Selector Component
 * Allows users to select which AI agent to interact with in chat
 */

import React, { useEffect, useState } from 'react';
import { AgentService } from '../../services/AgentService';
import type { AIAgent, SelectedAgent } from '../../types/agent';
import { Button } from '../ui/Button';

interface AgentSelectorProps {
  projectId: string;
  selectedAgent: SelectedAgent | null;
  onAgentSelect: (agent: SelectedAgent) => void;
  className?: string;
}

export const AgentSelector: React.FC<AgentSelectorProps> = ({
  projectId,
  selectedAgent,
  onAgentSelect,
  className = ''
}) => {
  console.log('AgentSelector received selectedAgent:', selectedAgent);
  const [agents, setAgents] = useState<AIAgent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Load agents on component mount
  useEffect(() => {
    loadAgents();
  }, [projectId]);

  const loadAgents = async () => {
    try {
      setLoading(true);
      setError(null);
      const agentList = await AgentService.getAgents(projectId, { status: 'active' });
      setAgents(agentList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load agents');
    } finally {
      setLoading(false);
    }
  };

  const handleAgentSelect = (agent: AIAgent) => {
    const selectedAgent: SelectedAgent = {
      id: agent.id,
      name: agent.name,
      description: agent.description || '',
      avatar_url: agent.avatar_url || undefined,
      capabilities: agent.capabilities || [],
      system_prompt: agent.system_prompt || ''
    };

    onAgentSelect(selectedAgent);
    setShowDropdown(false);
    setSearchQuery('');
  };

  const filteredAgents = agents.filter(agent =>
    agent.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (agent.description && agent.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  if (loading) {
    return (
      <div className={`flex items-center space-x-2 ${className}`}>
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
        <span className="text-sm text-gray-600">Loading agents...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`text-sm text-red-600 ${className}`}>
        Error loading agents: {error}
      </div>
    );
  }

  if (agents.length === 0) {
    return (
      <div className={`text-sm text-gray-500 ${className}`}>
        No AI agents available
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      {/* Selected Agent Display */}
      <Button
        onClick={() => setShowDropdown(!showDropdown)}
        className="w-full justify-between bg-white border border-gray-300 hover:bg-gray-50 text-gray-900 min-w-0"
      >
        <div className="flex items-center space-x-3 min-w-0 flex-1">
          {selectedAgent?.avatar_url ? (
            <img
              src={selectedAgent.avatar_url}
              alt={selectedAgent.name}
              className="w-6 h-6 rounded-full flex-shrink-0"
            />
          ) : selectedAgent ? (
            <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-blue-600 text-xs font-semibold">
                {selectedAgent.name.charAt(0)}
              </span>
            </div>
          ) : (
            <div className="w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0">
              <svg className="w-3 h-3 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
              </svg>
            </div>
          )}
          <span className="text-left flex-1 min-w-0 text-gray-900 font-medium">
            {selectedAgent ? (selectedAgent.name || 'Unknown Agent') : 'Select an AI Agent'}
          </span>
        </div>
        <svg
          className={`w-4 h-4 transition-transform ${showDropdown ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </Button>

      {/* Dropdown */}
      {showDropdown && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-300 rounded-md shadow-lg z-50 max-h-96 overflow-hidden">
          {/* Search */}
          <div className="p-3 border-b border-gray-200">
            <input
              type="text"
              placeholder="Search agents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              autoFocus
            />
          </div>

          {/* Agent List */}
          <div className="max-h-64 overflow-y-auto">
            {filteredAgents.length === 0 ? (
              <div className="p-4 text-center text-gray-500 text-sm">
                {searchQuery ? 'No agents found matching your search.' : 'No agents available.'}
              </div>
            ) : (
              filteredAgents.map(agent => (
                <AgentOption
                  key={agent.id}
                  agent={agent}
                  isSelected={selectedAgent?.id === agent.id}
                  onSelect={() => handleAgentSelect(agent)}
                />
              ))
            )}
          </div>
        </div>
      )}

      {/* Click outside to close */}
      {showDropdown && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setShowDropdown(false)}
        />
      )}
    </div>
  );
};

// Agent Option Component
interface AgentOptionProps {
  agent: AIAgent;
  isSelected: boolean;
  onSelect: () => void;
}

const AgentOption: React.FC<AgentOptionProps> = ({
  agent,
  isSelected,
  onSelect
}) => {
  return (
    <button
      onClick={onSelect}
      className={`w-full p-3 text-left hover:bg-gray-50 transition-colors ${isSelected ? 'bg-blue-50 border-l-4 border-blue-500' : ''
        }`}
    >
      <div className="flex items-start space-x-3">
        {agent.avatar_url ? (
          <img
            src={agent.avatar_url}
            alt={agent.name}
            className="w-8 h-8 rounded-full flex-shrink-0"
          />
        ) : (
          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
            <span className="text-blue-600 text-sm font-semibold">
              {agent.name.charAt(0)}
            </span>
          </div>
        )}

        <div className="flex-1 min-w-0">
          <div className="flex items-center space-x-2">
            <h4 className="text-sm font-medium text-gray-900 truncate">
              {agent.name}
            </h4>
            {agent.is_default && (
              <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                Default
              </span>
            )}
            {!agent.is_active && (
              <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                Inactive
              </span>
            )}
          </div>
          <p className="text-xs text-gray-600 mt-1 line-clamp-2">
            {agent.description}
          </p>
          <div className="flex items-center space-x-2 mt-2">
            <span className="text-xs text-gray-500">{agent.provider}</span>
            <span className="text-xs text-gray-400">•</span>
            <span className="text-xs text-gray-500">{agent.model}</span>
            {agent.capabilities && agent.capabilities.length > 0 && (
              <>
                <span className="text-xs text-gray-400">•</span>
                <span className="text-xs text-gray-500">
                  {agent.capabilities.length} capabilities
                </span>
              </>
            )}
          </div>
        </div>

        {isSelected && (
          <div className="flex-shrink-0">
            <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </div>
        )}
      </div>
    </button>
  );
};

// Compact Agent Selector (for smaller spaces)
interface CompactAgentSelectorProps {
  projectId: string;
  selectedAgent: SelectedAgent | null;
  onAgentSelect: (agent: SelectedAgent) => void;
  className?: string;
}

export const CompactAgentSelector: React.FC<CompactAgentSelectorProps> = ({
  projectId,
  selectedAgent,
  onAgentSelect,
  className = ''
}) => {
  const [agents, setAgents] = useState<AIAgent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadAgents = async () => {
      try {
        const agentList = await AgentService.getAgents(projectId, { status: 'active' });
        setAgents(agentList);
      } catch (error) {
        console.error('Error loading agents:', error);
      } finally {
        setLoading(false);
      }
    };

    loadAgents();
  }, [projectId]);

  const handleAgentSelect = (agent: AIAgent) => {
    const selectedAgent: SelectedAgent = {
      id: agent.id,
      name: agent.name,
      description: agent.description || '',
      avatar_url: agent.avatar_url || undefined,
      capabilities: agent.capabilities || [],
      system_prompt: agent.system_prompt || ''
    };

    onAgentSelect(selectedAgent);
  };

  if (loading) {
    return (
      <div className={`flex items-center space-x-2 ${className}`}>
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
        <span className="text-sm text-gray-600">Loading...</span>
      </div>
    );
  }

  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      <span className="text-sm text-gray-600">Agent:</span>
      <select
        value={selectedAgent?.id || ''}
        onChange={(e) => {
          const agent = agents.find(a => a.id === e.target.value);
          if (agent) handleAgentSelect(agent);
        }}
        className="px-3 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <option value="">Select Agent</option>
        {agents.map(agent => (
          <option key={agent.id} value={agent.id}>
            {agent.name}
          </option>
        ))}
      </select>
    </div>
  );
};
