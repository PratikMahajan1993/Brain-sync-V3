import { Edit3, Save, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { AgentService } from '../../services/AgentService';
import type { AIAgent } from '../../types/agent';

interface UsageGuidelinesTabProps {
  projectId: string;
}

export const UsageGuidelinesTab: React.FC<UsageGuidelinesTabProps> = ({ projectId }) => {
  const [agents, setAgents] = useState<AIAgent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingAgent, setEditingAgent] = useState<string | null>(null);
  const [editingGuidelines, setEditingGuidelines] = useState<string>('');
  const [saving, setSaving] = useState(false);

  // Load agents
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
      console.error('Error loading agents:', err);
      setError('Failed to load AI agents');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (agent: AIAgent) => {
    setEditingAgent(agent.id);
    setEditingGuidelines(agent.usage_guidelines || '');
  };

  const handleCancel = () => {
    setEditingAgent(null);
    setEditingGuidelines('');
  };

  const handleSave = async () => {
    if (!editingAgent) return;

    setSaving(true);
    try {
      await AgentService.updateAgent(editingAgent, {
        usage_guidelines: editingGuidelines
      });

      // Update local state
      setAgents(prev => prev.map(agent =>
        agent.id === editingAgent
          ? { ...agent, usage_guidelines: editingGuidelines }
          : agent
      ));

      setEditingAgent(null);
      setEditingGuidelines('');
    } catch (err) {
      console.error('Error saving usage guidelines:', err);
      setError('Failed to save usage guidelines');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 h-full flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading AI agents...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 h-full flex items-center justify-center">
        <div className="text-center">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6">
            <p className="text-red-800">{error}</p>
            <button
              onClick={loadAgents}
              className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 h-full overflow-y-auto">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">AI Agent Usage Guidelines</h3>
        <p className="text-sm text-gray-600">
          View and edit usage guidelines for your AI agents. These guidelines help users understand when and how to use each agent effectively.
        </p>
      </div>

      {agents.length === 0 ? (
        <div className="text-center py-12">
          <div className="mx-auto h-16 w-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
            <svg className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <h4 className="text-lg font-medium text-gray-900 mb-2">No AI Agents</h4>
          <p className="text-gray-600">No AI agents found in this project.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {agents.map((agent) => (
            <div key={agent.id} className="border border-gray-200 rounded-lg p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h4 className="text-lg font-semibold text-gray-900 mb-1">{agent.name}</h4>
                  <p className="text-sm text-gray-600 mb-2">{agent.description}</p>
                  <div className="flex items-center space-x-4 text-xs text-gray-500">
                    <span>Provider: {agent.provider}</span>
                    <span>Model: {agent.model}</span>
                    <span className={`px-2 py-1 rounded-full ${agent.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                      {agent.status}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => handleEdit(agent)}
                  className="flex items-center px-3 py-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                >
                  <Edit3 className="w-4 h-4 mr-2" />
                  Edit Guidelines
                </button>
              </div>

              {editingAgent === agent.id ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Usage Guidelines
                    </label>
                    <textarea
                      value={editingGuidelines}
                      onChange={(e) => setEditingGuidelines(e.target.value)}
                      rows={8}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono text-sm"
                      placeholder="Enter usage guidelines in Markdown format..."
                    />
                  </div>
                  <div className="flex items-center justify-end space-x-3">
                    <button
                      onClick={handleCancel}
                      className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <X className="w-4 h-4 mr-2" />
                      Cancel
                    </button>
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <Save className="w-4 h-4 mr-2" />
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="border-t pt-4">
                  <h5 className="text-sm font-medium text-gray-700 mb-2">Current Usage Guidelines:</h5>
                  {agent.usage_guidelines ? (
                    <div className="prose prose-sm max-w-none prose-headings:text-gray-900 prose-p:text-gray-700 prose-strong:text-gray-900 prose-ul:text-gray-700 prose-ol:text-gray-700 prose-li:text-gray-700 prose-code:text-gray-800 prose-code:bg-gray-100 prose-code:px-1 prose-code:py-0.5 prose-code:rounded">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          h1: ({ children }) => <h1 className="text-lg font-semibold text-gray-900 mb-2">{children}</h1>,
                          h2: ({ children }) => <h2 className="text-base font-semibold text-gray-900 mb-2">{children}</h2>,
                          h3: ({ children }) => <h3 className="text-sm font-semibold text-gray-900 mb-1">{children}</h3>,
                          p: ({ children }) => <p className="text-gray-700 mb-2 text-sm">{children}</p>,
                          ul: ({ children }) => <ul className="list-disc list-inside mb-2 text-gray-700 space-y-1 text-sm">{children}</ul>,
                          ol: ({ children }) => <ol className="list-decimal list-inside mb-2 text-gray-700 space-y-1 text-sm">{children}</ol>,
                          li: ({ children }) => <li className="text-gray-700 text-sm">{children}</li>,
                          strong: ({ children }) => <strong className="font-semibold text-gray-900">{children}</strong>,
                          em: ({ children }) => <em className="italic text-gray-800">{children}</em>,
                          code: ({ children }) => <code className="bg-gray-100 text-gray-800 px-1 py-0.5 rounded text-xs font-mono">{children}</code>,
                          pre: ({ children }) => <pre className="bg-gray-100 text-gray-800 p-2 rounded overflow-x-auto text-xs font-mono">{children}</pre>,
                          blockquote: ({ children }) => <blockquote className="border-l-4 border-gray-300 pl-3 italic text-gray-600 my-2 text-sm">{children}</blockquote>,
                        }}
                      >
                        {agent.usage_guidelines}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <div className="text-gray-500 italic text-sm">
                      No usage guidelines defined. Click "Edit Guidelines" to add some.
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
