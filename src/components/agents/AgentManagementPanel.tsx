/**
 * Agent Management Panel
 * Allows project owners to create, edit, and manage AI agents
 */

import React, { useEffect, useState } from 'react';
import { CAPABILITY_DESCRIPTIONS, PROVIDER_CONFIGS } from '../../agents/config/defaultAgents';
import { AgentService } from '../../services/AgentService';
import { ApiKeyService } from '../../services/ApiKeyService';
import type { AIAgent, CreateAgentInput, UpdateAgentInput } from '../../types/agent';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';

interface AgentManagementPanelProps {
  projectId: string;
  currentUserId: string;
  isOwner: boolean;
}

export const AgentManagementPanel: React.FC<AgentManagementPanelProps> = ({
  projectId,
  currentUserId,
  isOwner
}) => {
  const [agents, setAgents] = useState<AIAgent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingAgent, setEditingAgent] = useState<AIAgent | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Load agents on component mount
  useEffect(() => {
    loadAgents();
  }, [projectId]);

  const loadAgents = async () => {
    try {
      setLoading(true);
      setError(null);
      const agentList = await AgentService.getAgents(projectId);
      setAgents(agentList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load agents');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAgent = async (input: CreateAgentInput) => {
    try {
      const newAgent = await AgentService.createAgent(projectId, input, currentUserId);
      setAgents(prev => [newAgent, ...prev]);
      setShowCreateModal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create agent');
    }
  };

  const handleUpdateAgent = async (agentId: string, input: UpdateAgentInput) => {
    try {
      const updatedAgent = await AgentService.updateAgent(agentId, input);
      setAgents(prev => prev.map(agent =>
        agent.id === agentId ? updatedAgent : agent
      ));
      setEditingAgent(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update agent');
    }
  };

  const handleDeleteAgent = async (agentId: string) => {
    if (!confirm('Are you sure you want to delete this agent?')) return;

    try {
      await AgentService.deleteAgent(agentId);
      setAgents(prev => prev.filter(agent => agent.id !== agentId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete agent');
    }
  };

  const handleToggleStatus = async (agentId: string) => {
    try {
      const updatedAgent = await AgentService.toggleAgentStatus(agentId);
      setAgents(prev => prev.map(agent =>
        agent.id === agentId ? updatedAgent : agent
      ));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to toggle agent status');
    }
  };

  const filteredAgents = agents.filter(agent =>
    agent.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (agent.description && agent.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  if (!isOwner) {
    return (
      <div className="p-6 text-center text-gray-500">
        <p>Only project owners can manage AI agents.</p>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">AI Agents</h2>
          <p className="text-gray-600">Manage AI specialists for your project</p>
        </div>
        <Button
          onClick={() => setShowCreateModal(true)}
          className="bg-blue-600 hover:bg-blue-700"
        >
          Create Agent
        </Button>
      </div>

      {/* Search */}
      <div className="mb-6">
        <Input
          type="text"
          placeholder="Search agents..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full max-w-md"
        />
      </div>

      {/* Error Display */}
      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-600">{error}</p>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading agents...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAgents.map(agent => (
            <AgentCard
              key={agent.id}
              agent={agent}
              onEdit={() => setEditingAgent(agent)}
              onDelete={() => handleDeleteAgent(agent.id)}
              onToggleStatus={() => handleToggleStatus(agent.id)}
            />
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && filteredAgents.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No agents found</h3>
          <p className="text-gray-600 mb-4">
            {searchQuery ? 'Try adjusting your search terms.' : 'Create your first AI agent to get started.'}
          </p>
          {!searchQuery && (
            <Button
              onClick={() => setShowCreateModal(true)}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Create Agent
            </Button>
          )}
        </div>
      )}

      {/* Create/Edit Modal */}
      {(showCreateModal || editingAgent) && (
        <AgentModal
          agent={editingAgent}
          onClose={() => {
            setShowCreateModal(false);
            setEditingAgent(null);
          }}
          onSave={editingAgent ?
            (input) => handleUpdateAgent(editingAgent.id, input as UpdateAgentInput) :
            (input) => handleCreateAgent(input as CreateAgentInput)
          }
        />
      )}
    </div>
  );
};

// Agent Card Component
interface AgentCardProps {
  agent: AIAgent;
  onEdit: () => void;
  onDelete: () => void;
  onToggleStatus: () => void;
}

const AgentCard: React.FC<AgentCardProps> = ({
  agent,
  onEdit,
  onDelete,
  onToggleStatus
}) => {
  return (
    <Card className="p-6">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          {agent.avatar_url ? (
            <img
              src={agent.avatar_url}
              alt={agent.name}
              className="w-10 h-10 rounded-full"
            />
          ) : (
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
              <span className="text-blue-600 font-semibold">
                {agent.name.charAt(0)}
              </span>
            </div>
          )}
          <div>
            <h3 className="font-semibold text-gray-900">{agent.name}</h3>
            <p className="text-sm text-gray-500">{agent.provider}</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={onToggleStatus}
            className={`px-2 py-1 rounded text-xs font-medium ${agent.is_active
              ? 'bg-green-100 text-green-800'
              : 'bg-gray-100 text-gray-800'
              }`}
          >
            {agent.is_active ? 'Active' : 'Inactive'}
          </button>
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                const dropdown = e.currentTarget.nextElementSibling as HTMLElement;
                dropdown.classList.toggle('hidden');
              }}
              className="p-1 text-gray-400 hover:text-gray-600"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
              </svg>
            </button>
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-10 hidden">
              <div className="py-1">
                <button
                  onClick={onEdit}
                  className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                >
                  Edit
                </button>
                <button
                  onClick={onDelete}
                  className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <p className="text-gray-600 text-sm mb-4">{agent.description}</p>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500">Model:</span>
          <span className="font-medium">{agent.model}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500">Type:</span>
          <span className="font-medium">
            {agent.is_default ? 'Default' : 'Custom'}
          </span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500">Capabilities:</span>
          <span className="font-medium">{agent.capabilities?.length || 0}</span>
        </div>
      </div>

      {agent.capabilities && agent.capabilities.length > 0 && (
        <div className="mt-4">
          <div className="flex flex-wrap gap-1">
            {agent.capabilities.slice(0, 3).map(capability => (
              <span
                key={capability}
                className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded"
              >
                {CAPABILITY_DESCRIPTIONS[capability] || capability}
              </span>
            ))}
            {agent.capabilities.length > 3 && (
              <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
                +{agent.capabilities.length - 3} more
              </span>
            )}
          </div>
        </div>
      )}
    </Card>
  );
};

// Agent Modal Component
interface AgentModalProps {
  agent?: AIAgent | null;
  onClose: () => void;
  onSave: (input: CreateAgentInput | UpdateAgentInput) => void;
}

const AgentModal: React.FC<AgentModalProps> = ({ agent, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    name: agent?.name || '',
    description: agent?.description || '',
    provider: agent?.provider || 'gemini',
    model: agent?.model || 'gemini-2.0-flash-exp',
    api_key: '',
    system_prompt: agent?.system_prompt || '',
    avatar_url: agent?.avatar_url || '',
    capabilities: agent?.capabilities || []
  });
  const [saving, setSaving] = useState(false);
  const [testingApiKey, setTestingApiKey] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      await onSave(formData);
    } catch (error) {
      console.error('Error saving agent:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleTestApiKey = async () => {
    if (!formData.api_key) return;

    setTestingApiKey(true);
    try {
      const result = await ApiKeyService.testApiKey(formData.provider, formData.api_key);
      if (result.isValid) {
        alert('API key is valid!');
      } else {
        alert(`API key test failed: ${result.error}`);
      }
    } catch (error) {
      alert(`Error testing API key: ${error}`);
    } finally {
      setTestingApiKey(false);
    }
  };

  const availableModels = PROVIDER_CONFIGS[formData.provider as keyof typeof PROVIDER_CONFIGS]?.models || [];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-lg font-semibold">
            {agent ? 'Edit Agent' : 'Create Agent'}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Agent Name *
              </label>
              <Input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Provider *
              </label>
              <select
                value={formData.provider}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  provider: e.target.value as any,
                  model: PROVIDER_CONFIGS[e.target.value as keyof typeof PROVIDER_CONFIGS]?.default_model || ''
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {Object.entries(PROVIDER_CONFIGS).map(([key, config]) => (
                  <option key={key} value={key}>{config.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description *
            </label>
            <Input
              type="text"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Model *
              </label>
              <select
                value={formData.model}
                onChange={(e) => setFormData(prev => ({ ...prev, model: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {availableModels.map(model => (
                  <option key={model} value={model}>{model}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Avatar URL
              </label>
              <Input
                type="url"
                value={formData.avatar_url}
                onChange={(e) => setFormData(prev => ({ ...prev, avatar_url: e.target.value }))}
                placeholder="https://example.com/avatar.png"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              API Key {formData.provider !== 'gemini' && '*'}
            </label>
            <div className="flex space-x-2">
              <Input
                type="password"
                value={formData.api_key}
                onChange={(e) => setFormData(prev => ({ ...prev, api_key: e.target.value }))}
                placeholder={formData.provider === 'gemini' ? 'Optional - will use default key' : 'Enter API key'}
                required={formData.provider !== 'gemini'}
              />
              {formData.api_key && (
                <Button
                  type="button"
                  onClick={handleTestApiKey}
                  disabled={testingApiKey}
                  className="bg-gray-600 hover:bg-gray-700"
                >
                  {testingApiKey ? 'Testing...' : 'Test'}
                </Button>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              System Prompt *
            </label>
            <textarea
              value={formData.system_prompt}
              onChange={(e) => setFormData(prev => ({ ...prev, system_prompt: e.target.value }))}
              rows={6}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div className="flex justify-end space-x-3">
            <Button
              type="button"
              onClick={onClose}
              className="bg-gray-300 hover:bg-gray-400"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {saving ? 'Saving...' : (agent ? 'Update' : 'Create')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
