import { Edit3, Plus, Sparkles, Trash2, Users } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAutoSave } from '../../../hooks/useAutoSave';
import { BootstrapSessionService } from '../../../services/BootstrapSessionService';
import { GeminiBootstrapClient } from '../../../services/GeminiBootstrapClient';
import type { BasicAgentInfo, ProjectBasicInfo } from '../../../types/bootstrap';

interface AIAgentRosterFormProps {
  sessionId: string;
  projectData: ProjectBasicInfo;
  initialAgents?: BasicAgentInfo[];
  onNext: () => void;
  onBack: () => void;
}

export const AIAgentRosterForm: React.FC<AIAgentRosterFormProps> = ({
  sessionId,
  projectData,
  initialAgents = [],
  onNext,
  onBack
}) => {
  const [agents, setAgents] = useState<BasicAgentInfo[]>(initialAgents);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedAgent, setExpandedAgent] = useState<number | null>(null);

  // Auto-save functionality
  const { isSaving } = useAutoSave(agents, {
    onSave: async (agentData) => {
      try {
        await BootstrapSessionService.saveAIAgentRoster(sessionId, agentData);
      } catch (error) {
        console.error('Auto-save failed:', error);
      }
    },
    // Using default delay of 60 seconds (1 minute)
  });

  // Generate AI agents on mount if not already loaded
  useEffect(() => {
    if (!initialAgents || initialAgents.length === 0) {
      generateAIAgents();
    }
  }, []);

  const generateAIAgents = async () => {
    setIsGenerating(true);
    setError(null);

    try {
      const generatedAgents = await GeminiBootstrapClient.generateAIAgentRoster(
        projectData,
        projectData.knowledgeFiles || [],
        sessionId
      );
      // Ensure we always have an array
      setAgents(Array.isArray(generatedAgents) ? generatedAgents : []);
    } catch (err) {
      console.error('Error generating AI agents:', err);
      setError('Failed to generate AI agents. Please try again.');
      // Ensure agents is still an array even on error
      setAgents([]);
    } finally {
      setIsGenerating(false);
    }
  };

  const addCustomAgent = () => {
    const newAgent: BasicAgentInfo = {
      id: `custom-${Date.now()}`,
      name: 'Custom Agent',
      description: 'A custom AI agent for this project',
      capabilities: ['content_generation', 'problem_solving'],
      priority: 3
    };

    setAgents([...(agents || []), newAgent]);
    setExpandedAgent((agents || []).length);
  };

  const updateAgent = (index: number, updates: Partial<BasicAgentInfo>) => {
    const updated = [...(agents || [])];
    updated[index] = { ...updated[index], ...updates };
    setAgents(updated);
  };

  const removeAgent = (index: number) => {
    if ((agents || []).length <= 1) {
      setError('At least one AI agent is required');
      return;
    }

    const updated = (agents || []).filter((_, i) => i !== index);
    setAgents(updated);

    if (expandedAgent === index) {
      setExpandedAgent(null);
    } else if (expandedAgent && expandedAgent > index) {
      setExpandedAgent(expandedAgent - 1);
    }
  };

  const handleNext = async () => {
    // Validation
    const validAgents = (agents || []).filter(agent =>
      agent.name.trim() &&
      agent.description.trim() &&
      agent.capabilities.length > 0
    );

    if (validAgents.length === 0) {
      setError('At least one valid AI agent is required');
      return;
    }

    try {
      await BootstrapSessionService.saveAIAgentRoster(sessionId, validAgents);
      onNext();
    } catch (err) {
      console.error('Error saving AI agents:', err);
      setError('Failed to save AI agents. Please try again.');
    }
  };

  const capabilityDescriptions: Record<string, string> = {
    strategic_thinking: 'Strategic planning and business analysis',
    design_analysis: 'UI/UX design and visual thinking',
    technical_implementation: 'Code architecture and technical solutions',
    research_analysis: 'Data analysis and research synthesis',
    content_generation: 'Writing and content creation',
    data_analysis: 'Data interpretation and insights',
    problem_solving: 'Creative problem solving and troubleshooting',
    creative_ideation: 'Brainstorming and creative thinking',
    code_review: 'Code quality and best practices',
    documentation: 'Technical writing and documentation',
    canvas_annotation: 'Canvas drawing and annotation',
    real_time_collaboration: 'Live collaboration and teamwork',
    compliance_analysis: 'Compliance and regulatory guidance',
    regulatory_guidance: 'Regulatory compliance expertise'
  };

  const getPriorityColor = (priority: number) => {
    switch (priority) {
      case 1: return 'text-red-600 bg-red-100';
      case 2: return 'text-orange-600 bg-orange-100';
      case 3: return 'text-yellow-600 bg-yellow-100';
      case 4: return 'text-blue-600 bg-blue-100';
      case 5: return 'text-green-600 bg-green-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getPriorityLabel = (priority: number) => {
    switch (priority) {
      case 1: return 'Low';
      case 2: return 'Low-Medium';
      case 3: return 'Medium';
      case 4: return 'Medium-High';
      case 5: return 'High';
      default: return 'Unknown';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">AI Agent Roster</h2>
        <p className="text-gray-600">
          Define the AI agents that will help with different aspects of your project
        </p>
      </div>

      {/* Project Context */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h3 className="text-sm font-medium text-gray-700 mb-2">Project Context</h3>
        <div className="text-sm text-gray-600">
          <p><strong>Project:</strong> {projectData.name}</p>
          <p><strong>Domain:</strong> {projectData.domain}</p>
          <p><strong>Complexity:</strong> {projectData.complexity}</p>
          <p><strong>Knowledge Files:</strong> {projectData.knowledgeFiles?.map(f => f.title).join(', ') || 'None'}</p>
        </div>
      </div>

      {/* Auto-save indicator */}
      {isSaving && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <div className="flex items-center">
            <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-blue-500" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <span className="text-sm text-blue-700">Auto-saving...</span>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <div className="flex items-center">
            <svg className="h-5 w-5 text-red-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <span className="text-sm text-red-700">{error}</span>
          </div>
        </div>
      )}

      {/* Loading State */}
      {isGenerating && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center">
            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-blue-500" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <span className="text-sm text-blue-700">Generating AI agents...</span>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex justify-between items-center">
        <button
          onClick={generateAIAgents}
          disabled={isGenerating}
          className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 transition-colors flex items-center"
        >
          <Sparkles className="w-4 h-4 mr-2" />
          {isGenerating ? 'Generating...' : 'Suggest More Agents'}
        </button>
        <button
          onClick={addCustomAgent}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Custom Agent
        </button>
      </div>

      {/* Agent Cards */}
      <div className="space-y-4">
        {(agents || []).map((agent, index) => (
          <div key={agent.id} className="border border-gray-200 rounded-lg overflow-hidden">
            {/* Agent Header */}
            <div className="p-4 bg-gray-50 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                    <Users className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{agent.name}</h3>
                    <p className="text-sm text-gray-600">{agent.description}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <span className={`px-2 py-1 text-xs rounded-full ${getPriorityColor(agent.priority)}`}>
                    {getPriorityLabel(agent.priority)} Priority
                  </span>
                  <button
                    onClick={() => setExpandedAgent(expandedAgent === index ? null : index)}
                    className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 transition-colors flex items-center"
                  >
                    <Edit3 className="w-4 h-4 mr-1" />
                    {expandedAgent === index ? 'Collapse' : 'Edit'}
                  </button>
                  <button
                    onClick={() => removeAgent(index)}
                    disabled={(agents || []).length <= 1}
                    className="p-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Capabilities */}
              <div className="mt-3">
                <div className="flex flex-wrap gap-2">
                  {agent.capabilities.map((capability, capIndex) => (
                    <span
                      key={capIndex}
                      className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
                      title={capabilityDescriptions[capability] || capability}
                    >
                      {capability.replace(/_/g, ' ')}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Expanded Editor */}
            {expandedAgent === index && (
              <div className="p-4 space-y-4">
                {/* Basic Info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Agent Name *
                    </label>
                    <input
                      type="text"
                      value={agent.name}
                      onChange={(e) => updateAgent(index, { name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Priority
                    </label>
                    <select
                      value={agent.priority}
                      onChange={(e) => updateAgent(index, { priority: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value={1}>Low</option>
                      <option value={2}>Low-Medium</option>
                      <option value={3}>Medium</option>
                      <option value={4}>Medium-High</option>
                      <option value={5}>High</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description *
                  </label>
                  <textarea
                    value={agent.description}
                    onChange={(e) => updateAgent(index, { description: e.target.value })}
                    rows={2}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  />
                </div>

                {/* Capabilities */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Capabilities *
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {Object.entries(capabilityDescriptions).map(([capability, description]) => (
                      <label key={capability} className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={agent.capabilities.includes(capability)}
                          onChange={(e) => {
                            const capabilities = e.target.checked
                              ? [...agent.capabilities, capability]
                              : agent.capabilities.filter(c => c !== capability);
                            updateAgent(index, { capabilities });
                          }}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-sm text-gray-700" title={description}>
                          {capability.replace(/_/g, ' ')}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex justify-between">
        <button
          onClick={onBack}
          className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          disabled={isGenerating}
        >
          Back
        </button>
        <button
          onClick={handleNext}
          disabled={isGenerating || (agents || []).length === 0}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          Next: Configure Prompts
        </button>
      </div>
    </div>
  );
};

