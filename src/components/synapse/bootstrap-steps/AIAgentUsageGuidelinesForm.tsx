import { CheckCircle, ChevronLeft, ChevronRight, Sparkles, Users } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useAutoSave } from '../../../hooks/useAutoSave';
import { BootstrapSessionService } from '../../../services/BootstrapSessionService';
import { GeminiBootstrapClient } from '../../../services/GeminiBootstrapClient';
import type { AgentWithGuidelines, ProjectContext } from '../../../types/bootstrap';

interface AIAgentUsageGuidelinesFormProps {
  sessionId: string;
  projectData: {
    name: string;
    missionStatement: string;
    domain: string;
    complexity: string;
    knowledgeFiles: Array<{ title: string; description?: string }>;
  };
  initialAgents?: AgentWithGuidelines[];
  onNext: () => void;
  onBack: () => void;
}

export const AIAgentUsageGuidelinesForm: React.FC<AIAgentUsageGuidelinesFormProps> = ({
  sessionId,
  projectData,
  initialAgents = [],
  onNext,
  onBack
}) => {
  const [agents, setAgents] = useState<AgentWithGuidelines[]>(initialAgents);
  const [currentAgentIndex, setCurrentAgentIndex] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedGuidelines, setGeneratedGuidelines] = useState<Record<string, string>>({});

  // Auto-save functionality
  const { isSaving } = useAutoSave(agents, {
    onSave: async (agentData) => {
      try {
        await BootstrapSessionService.saveAIAgentUsageGuidelines(sessionId, agentData);
      } catch (error) {
        console.error('Auto-save failed:', error);
      }
    },
    // Using default delay of 60 seconds (1 minute)
  });

  // Load agents from session if not provided
  useEffect(() => {
    if (!initialAgents || initialAgents.length === 0) {
      loadAgentsFromSession();
    }
  }, []);

  const loadAgentsFromSession = async () => {
    try {
      const session = await BootstrapSessionService.getSession(sessionId);
      if (session?.ai_agents_data) {
        // Convert AgentWithPrompt to AgentWithGuidelines
        const agentsWithGuidelines: AgentWithGuidelines[] = session.ai_agents_data.map(agent => ({
          ...agent,
          system_prompt: agent.system_prompt || '',
          usage_guidelines: agent.usage_guidelines || ''
        }));
        setAgents(agentsWithGuidelines);
      }
    } catch (err) {
      console.error('Error loading agents from session:', err);
    }
  };

  const generateUsageGuidelines = async (agentIndex: number) => {
    if (!agents[agentIndex]) return;

    setIsGenerating(true);
    setError(null);

    try {
      const agent = agents[agentIndex];
      const projectContext: ProjectContext = {
        projectInfo: {
          name: projectData.name,
          description: '',
          missionStatement: projectData.missionStatement,
          goals: [],
          domain: projectData.domain,
          complexity: projectData.complexity
        },
        knowledgeFiles: projectData.knowledgeFiles.map(f => ({
          title: f.title,
          description: f.description || ''
        })),
        existingAgents: agents.filter((_, i) => i !== agentIndex)
      };

      const usageGuidelines = await GeminiBootstrapClient.generateAgentUsageGuidelines(
        agent,
        projectContext,
        sessionId
      );

      // Update the agent with the generated guidelines
      const updatedAgents = [...agents];
      updatedAgents[agentIndex] = {
        ...updatedAgents[agentIndex],
        usage_guidelines: usageGuidelines
      };
      setAgents(updatedAgents);

      // Track generated guidelines
      setGeneratedGuidelines(prev => ({
        ...prev,
        [agent.id]: usageGuidelines
      }));
    } catch (err) {
      console.error('Error generating usage guidelines:', err);
      setError(`Failed to generate usage guidelines for ${agents[agentIndex].name}. Please try again.`);
    } finally {
      setIsGenerating(false);
    }
  };

  const generateAllGuidelines = async () => {
    setIsGenerating(true);
    setError(null);

    try {
      const updatedAgents = [...agents];
      const newGeneratedGuidelines = { ...generatedGuidelines };

      for (let i = 0; i < agents.length; i++) {
        const agent = agents[i];
        const projectContext: ProjectContext = {
          projectInfo: {
            name: projectData.name,
            description: '',
            missionStatement: projectData.missionStatement,
            goals: [],
            domain: projectData.domain,
            complexity: projectData.complexity
          },
          knowledgeFiles: projectData.knowledgeFiles.map(f => ({
            title: f.title,
            description: f.description || ''
          })),
          existingAgents: agents.filter((_, index) => index !== i)
        };

        const usageGuidelines = await GeminiBootstrapClient.generateAgentUsageGuidelines(
          agent,
          projectContext,
          sessionId
        );

        updatedAgents[i] = {
          ...updatedAgents[i],
          usage_guidelines: usageGuidelines
        };

        newGeneratedGuidelines[agent.id] = usageGuidelines;
      }

      setAgents(updatedAgents);
      setGeneratedGuidelines(newGeneratedGuidelines);
    } catch (err) {
      console.error('Error generating all usage guidelines:', err);
      setError('Failed to generate usage guidelines. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const updateAgentGuidelines = (agentIndex: number, guidelines: string) => {
    const updatedAgents = [...agents];
    updatedAgents[agentIndex] = {
      ...updatedAgents[agentIndex],
      usage_guidelines: guidelines
    };
    setAgents(updatedAgents);
  };

  const handleNext = async () => {
    // Validation
    const validAgents = agents.filter(agent =>
      agent.name.trim() &&
      agent.description.trim() &&
      agent.system_prompt.trim() &&
      agent.usage_guidelines.trim() &&
      agent.capabilities.length > 0
    );

    if (validAgents.length === 0) {
      setError('At least one agent with complete configuration is required');
      return;
    }

    try {
      await BootstrapSessionService.saveAIAgentUsageGuidelines(sessionId, validAgents);
      onNext();
    } catch (err) {
      console.error('Error saving usage guidelines:', err);
      setError('Failed to save usage guidelines. Please try again.');
    }
  };

  const currentAgent = agents[currentAgentIndex] || null;

  // Show loading state if no agents are available
  if (!agents || agents.length === 0) {
    return (
      <div className="space-y-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">AI Agent Usage Guidelines</h2>
          <p className="text-gray-600">
            No AI agents available. Please go back to the previous step to create AI agents first.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">AI Agent Usage Guidelines</h2>
        <p className="text-gray-600">
          Create comprehensive usage guidelines for each AI agent to help users understand when and how to use them
        </p>
      </div>

      {/* Project Context */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h3 className="text-sm font-medium text-gray-700 mb-2">Project Context</h3>
        <div className="text-sm text-gray-600">
          <p><strong>Project:</strong> {projectData.name}</p>
          <p><strong>Domain:</strong> {projectData.domain}</p>
          <p><strong>Complexity:</strong> {projectData.complexity}</p>
          <p><strong>Knowledge Files:</strong> {projectData.knowledgeFiles.map(f => f.title).join(', ')}</p>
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
            <span className="text-sm text-blue-700">Generating usage guidelines...</span>
          </div>
        </div>
      )}

      {/* Agent Navigation */}
      {agents.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Usage Guidelines Configuration</h3>
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-600">
                {currentAgentIndex + 1} of {agents.length}
              </span>
              <button
                onClick={generateAllGuidelines}
                disabled={isGenerating}
                className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center"
              >
                <Sparkles className="w-4 h-4 mr-1" />
                Generate All
              </button>
            </div>
          </div>

          {/* Agent Selector */}
          <div className="flex space-x-2 mb-4">
            {agents.map((agent, index) => (
              <button
                key={agent.id}
                onClick={() => setCurrentAgentIndex(index)}
                className={`px-3 py-2 text-sm rounded-lg transition-colors flex items-center ${index === currentAgentIndex
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
              >
                <Users className="w-4 h-4 mr-1" />
                {agent.name}
                {agent.usage_guidelines && agent.usage_guidelines.length > 100 && (
                  <CheckCircle className="w-3 h-3 ml-1" />
                )}
              </button>
            ))}
          </div>

          {/* Current Agent Details */}
          {currentAgent && (
            <div className="space-y-4">
              {/* Agent Info */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-2">{currentAgent.name}</h4>
                <p className="text-sm text-gray-600 mb-3">{currentAgent.description}</p>
                <div className="flex flex-wrap gap-2 mb-3">
                  {currentAgent.capabilities.map((capability, index) => (
                    <span
                      key={index}
                      className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
                    >
                      {capability.replace(/_/g, ' ')}
                    </span>
                  ))}
                </div>
                <div className="text-xs text-gray-500">
                  <strong>System Prompt:</strong> {currentAgent?.system_prompt?.length || 0} characters
                </div>
              </div>

              {/* Usage Guidelines Editor */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Usage Guidelines *
                  </label>
                  <button
                    onClick={() => generateUsageGuidelines(currentAgentIndex)}
                    disabled={isGenerating}
                    className="px-3 py-1 text-sm text-blue-600 hover:text-blue-800 disabled:opacity-50 transition-colors flex items-center"
                  >
                    <Sparkles className="w-4 h-4 mr-1" />
                    Generate
                  </button>
                </div>

                {/* Split View: Editor and Preview */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Editor */}
                  <div>
                    <div className="text-xs text-gray-500 mb-1">Editor</div>
                    <textarea
                      value={currentAgent?.usage_guidelines || ''}
                      onChange={(e) => updateAgentGuidelines(currentAgentIndex, e.target.value)}
                      rows={16}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none text-sm font-mono"
                      placeholder="Create comprehensive usage guidelines including when to use this agent, capabilities overview, example conversations, best practices, limitations, and recommended knowledge files..."
                    />
                    <div className="mt-2 text-xs text-gray-500">
                      {(currentAgent?.usage_guidelines || '').length} characters
                    </div>
                  </div>

                  {/* Markdown Preview */}
                  <div>
                    <div className="text-xs text-gray-500 mb-1">Preview</div>
                    <div className="w-full h-96 px-3 py-2 border border-gray-300 rounded-lg overflow-y-auto text-sm bg-gray-50">
                      {currentAgent?.usage_guidelines ? (
                        <div className="prose prose-sm max-w-none">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                          >
                            {currentAgent.usage_guidelines}
                          </ReactMarkdown>
                        </div>
                      ) : (
                        <div className="text-gray-400 italic">
                          Usage guidelines will appear here as you type...
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Completion Summary */}
      {agents.length > 0 && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <h3 className="text-sm font-medium text-green-800 mb-2">Configuration Summary</h3>
          <div className="space-y-1 text-sm text-green-700">
            <div className="flex items-center">
              <CheckCircle className="w-4 h-4 mr-2" />
              {agents.length} AI agents configured
            </div>
            <div className="flex items-center">
              <CheckCircle className="w-4 h-4 mr-2" />
              {agents.filter(a => a.system_prompt && a.system_prompt.length > 50).length} system prompts generated
            </div>
            <div className="flex items-center">
              <CheckCircle className="w-4 h-4 mr-2" />
              {agents.filter(a => a.usage_guidelines && a.usage_guidelines.length > 100).length} usage guidelines created
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex justify-between">
        <button
          onClick={onBack}
          className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors flex items-center"
          disabled={isGenerating}
        >
          <ChevronLeft className="w-4 h-4 mr-2" />
          Back
        </button>
        <button
          onClick={handleNext}
          disabled={isGenerating || agents.length === 0 || !agents.some(a => a.usage_guidelines && a.usage_guidelines.length > 100)}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center"
        >
          Next: Final Review
          <ChevronRight className="w-4 h-4 ml-2" />
        </button>
      </div>
    </div>
  );
};

