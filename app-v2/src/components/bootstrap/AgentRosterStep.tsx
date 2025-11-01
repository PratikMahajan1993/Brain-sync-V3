import { Bot, Loader2, Plus, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import type { BasicAgentInfo, BootstrapAIAgent, ProjectContext } from '@shared/types/bootstrap';
import { useBootstrapStore } from '../../stores/useBootstrapStore';
import { useToastStore } from '../../stores/useToastStore';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';
import { Textarea } from '../ui/Textarea';
import { Tabs } from '../ui/Tabs';

interface AgentRosterStepProps {
  onValidityChange: (isValid: boolean) => void;
}

export const AgentRosterStep: React.FC<AgentRosterStepProps> = ({ onValidityChange }) => {
  const {
    currentSession,
    updateSession,
    loading,
  } = useBootstrapStore();
  const { addToast } = useToastStore();

  const [activeTab, setActiveTab] = useState<'roster' | 'prompts' | 'guidelines'>('roster');
  const [agents, setAgents] = useState<BootstrapAIAgent[]>(
    (currentSession?.ai_agents_data || []) as BootstrapAIAgent[]
  );
  const [basicAgents, setBasicAgents] = useState<BasicAgentInfo[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingPromptIndex, setEditingPromptIndex] = useState<number | null>(null);
  const [editingGuidelinesIndex, setEditingGuidelinesIndex] = useState<number | null>(null);

  // Check validity: all agents should have prompts and guidelines
  useEffect(() => {
    const allComplete = agents.length > 0 && agents.every(a =>
      a.system_prompt && a.system_prompt.length > 50 &&
      a.usage_guidelines && a.usage_guidelines.length > 100
    );
    onValidityChange(allComplete);
  }, [agents, onValidityChange]);

  // Initialize: Generate roster if none exists
  useEffect(() => {
    if (!currentSession?.id || basicAgents.length > 0) return;

    const initialize = async () => {
      if (agents.length === 0 && basicAgents.length === 0) {
        await generateRoster();
      }
    };

    initialize();
  }, [currentSession?.id]);

  const generateRoster = async () => {
    if (!currentSession?.id) return;

    setIsGenerating(true);
    setError(null);

    try {
      const { GeminiBootstrapClient } = await import('@shared/services/GeminiBootstrapClient');

      if (!currentSession.project_name || !currentSession.mission_statement) {
        throw new Error('Project settings must be completed first');
      }

      const knowledgeFiles = (currentSession.knowledge_files_data || []).map(f => ({
        title: f.title,
        description: f.description || '',
      }));

      const roster = await GeminiBootstrapClient.generateAIAgentRoster(
        {
          name: currentSession.project_name,
          missionStatement: currentSession.mission_statement,
          domain: currentSession.gemini_initial_analysis?.domain || 'general',
          complexity: currentSession.gemini_initial_analysis?.complexity || 'medium',
          goals: currentSession.high_level_goals || [],
        },
        knowledgeFiles,
        currentSession.id
      );

      setBasicAgents(roster);

      // Convert to BootstrapAIAgent format
      const bootstrapAgents: BootstrapAIAgent[] = roster.map(agent => ({
        name: agent.name,
        description: agent.description,
        provider: 'gemini' as const,
        model: 'gemini-2.5-flash',
        system_prompt: '',
        capabilities: agent.capabilities,
        avatar_url: null,
        usage_guidelines: '',
      }));

      setAgents(bootstrapAgents);
      addToast('AI agent roster generated!', 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate roster';
      setError(message);
      addToast(message, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const generatePrompts = async () => {
    if (!currentSession?.id || agents.length === 0) return;

    setIsGenerating(true);
    setError(null);

    try {
      const { GeminiBootstrapClient } = await import('@shared/services/GeminiBootstrapClient');

      const knowledgeFiles = (currentSession.knowledge_files_data || []).map(f => ({
        title: f.title,
        description: f.description || '',
      }));

      const updatedAgents = await Promise.all(
        agents.map(async (agent, index) => {
          if (agent.system_prompt && agent.system_prompt.length > 50) {
            return agent; // Already has prompt
          }

          const basicAgent = basicAgents[index];
          if (!basicAgent) return agent;

          const prompt = await GeminiBootstrapClient.generateAgentSystemPrompt(
            basicAgent,
            {
              projectInfo: {
                name: currentSession.project_name || '',
                missionStatement: currentSession.mission_statement || '',
                domain: currentSession.gemini_initial_analysis?.domain || 'general',
                complexity: currentSession.gemini_initial_analysis?.complexity || 'medium',
                goals: currentSession.high_level_goals || [],
              },
              knowledgeFiles,
            },
            currentSession.id
          );

          return { ...agent, system_prompt: prompt };
        })
      );

      setAgents(updatedAgents);
      await updateSession(currentSession.id, {
        ai_agents_data: updatedAgents,
      });

      addToast('System prompts generated!', 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate prompts';
      setError(message);
      addToast(message, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const generateGuidelines = async () => {
    if (!currentSession?.id || agents.length === 0) return;

    setIsGenerating(true);
    setError(null);

    try {
      const { GeminiBootstrapClient } = await import('@shared/services/GeminiBootstrapClient');

      const knowledgeFiles = (currentSession.knowledge_files_data || []).map(f => ({
        title: f.title,
        description: f.description || '',
      }));

      const updatedAgents = await Promise.all(
        agents.map(async (agent, index) => {
          if (agent.usage_guidelines && agent.usage_guidelines.length > 100) {
            return agent; // Already has guidelines
          }

          const basicAgent = basicAgents[index];
          if (!basicAgent || !agent.system_prompt) return agent;

          const guidelines = await GeminiBootstrapClient.generateAgentUsageGuidelines(
            {
              ...basicAgent,
              system_prompt: agent.system_prompt,
            },
            {
              projectInfo: {
                name: currentSession.project_name || '',
                missionStatement: currentSession.mission_statement || '',
                domain: currentSession.gemini_initial_analysis?.domain || 'general',
                complexity: currentSession.gemini_initial_analysis?.complexity || 'medium',
                goals: currentSession.high_level_goals || [],
              },
              knowledgeFiles,
            },
            currentSession.id
          );

          return { ...agent, usage_guidelines: guidelines };
        })
      );

      setAgents(updatedAgents);
      await updateSession(currentSession.id, {
        ai_agents_data: updatedAgents,
      });

      addToast('Usage guidelines generated!', 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate guidelines';
      setError(message);
      addToast(message, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const removeAgent = (index: number) => {
    setAgents(prev => prev.filter((_, i) => i !== index));
    setBasicAgents(prev => prev.filter((_, i) => i !== index));
  };

  const updateAgentPrompt = (index: number, prompt: string) => {
    setAgents(prev =>
      prev.map((agent, i) => (i === index ? { ...agent, system_prompt: prompt } : agent))
    );
  };

  const updateAgentGuidelines = (index: number, guidelines: string) => {
    setAgents(prev =>
      prev.map((agent, i) => (i === index ? { ...agent, usage_guidelines: guidelines } : agent))
    );
  };

  if (agents.length === 0 && !isGenerating) {
    return (
      <div className="text-center py-12">
        <Bot className="w-12 h-12 text-textMuted mx-auto mb-4 opacity-50" />
        <p className="text-textMuted mb-4">No agents configured yet.</p>
        <Button variant="primary" onClick={generateRoster} disabled={loading}>
          <Sparkles className="w-4 h-4 mr-2" />
          Generate AI Agent Roster
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-text mb-2">Configure AI Agents</h3>
        <p className="text-sm text-textMuted">
          Set up specialized AI agents for your project. Generate roster, prompts, and usage guidelines.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-danger/10 border border-danger/30 rounded-lg">
          <p className="text-sm text-danger">{error}</p>
        </div>
      )}

      {/* Tabs for 3 sub-steps */}
      <Tabs
        value={activeTab}
        onChange={setActiveTab}
        tabs={[
          { value: 'roster', label: 'Agent Roster' },
          { value: 'prompts', label: 'System Prompts' },
          { value: 'guidelines', label: 'Usage Guidelines' },
        ]}
      >
        {/* Step 7a: Agent Roster */}
        {activeTab === 'roster' && (
          <div className="space-y-4 mt-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-textMuted">
                Review and edit the AI agent roster suggested for your project.
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={generateRoster}
                disabled={isGenerating || loading}
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Regenerate
                  </>
                )}
              </Button>
            </div>

            <div className="space-y-3">
              {agents.map((agent, index) => (
                <Card key={index}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-semibold text-text mb-1">{agent.name}</h4>
                        <p className="text-sm text-textMuted mb-2">{agent.description}</p>
                        <div className="flex flex-wrap gap-2">
                          {agent.capabilities.map((cap, i) => (
                            <span
                              key={i}
                              className="text-xs text-textMuted bg-surface px-2 py-1 rounded"
                            >
                              {cap}
                            </span>
                          ))}
                        </div>
                      </div>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => removeAgent(index)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="flex justify-end">
              <Button
                variant="primary"
                onClick={() => {
                  generatePrompts();
                  setActiveTab('prompts');
                }}
                disabled={agents.length === 0 || loading}
              >
                Generate Prompts →
              </Button>
            </div>
          </div>
        )}

        {/* Step 7b: System Prompts */}
        {activeTab === 'prompts' && (
          <div className="space-y-4 mt-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-textMuted">
                Review and edit system prompts for each agent.
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={generatePrompts}
                disabled={isGenerating || loading || agents.length === 0}
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Regenerate All
                  </>
                )}
              </Button>
            </div>

            <div className="space-y-4">
              {agents.map((agent, index) => (
                <Card key={index}>
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold text-text">{agent.name}</h4>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setEditingPromptIndex(editingPromptIndex === index ? null : index);
                          }}
                        >
                          {editingPromptIndex === index ? 'Done' : 'Edit'}
                        </Button>
                      </div>
                      {editingPromptIndex === index ? (
                        <Textarea
                          value={agent.system_prompt || ''}
                          onChange={(e) => updateAgentPrompt(index, e.target.value)}
                          rows={8}
                          className="font-mono text-sm"
                        />
                      ) : (
                        <p className="text-sm text-text bg-surface-2 p-3 rounded-lg whitespace-pre-wrap">
                          {agent.system_prompt || 'No prompt generated yet. Click "Regenerate All" to generate.'}
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="flex justify-end">
              <Button
                variant="primary"
                onClick={() => {
                  generateGuidelines();
                  setActiveTab('guidelines');
                }}
                disabled={agents.some(a => !a.system_prompt || a.system_prompt.length < 50) || loading}
              >
                Generate Guidelines →
              </Button>
            </div>
          </div>
        )}

        {/* Step 7c: Usage Guidelines */}
        {activeTab === 'guidelines' && (
          <div className="space-y-4 mt-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-textMuted">
                Review and edit usage guidelines for each agent.
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={generateGuidelines}
                disabled={isGenerating || loading || agents.length === 0}
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Regenerate All
                  </>
                )}
              </Button>
            </div>

            <div className="space-y-4">
              {agents.map((agent, index) => (
                <Card key={index}>
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold text-text">{agent.name}</h4>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setEditingGuidelinesIndex(editingGuidelinesIndex === index ? null : index);
                          }}
                        >
                          {editingGuidelinesIndex === index ? 'Done' : 'Edit'}
                        </Button>
                      </div>
                      {editingGuidelinesIndex === index ? (
                        <Textarea
                          value={agent.usage_guidelines || ''}
                          onChange={(e) => updateAgentGuidelines(index, e.target.value)}
                          rows={12}
                          className="font-mono text-sm"
                        />
                      ) : (
                        <div className="text-sm text-text bg-surface-2 p-3 rounded-lg prose prose-invert max-w-none">
                          <pre className="whitespace-pre-wrap text-sm">
                            {agent.usage_guidelines || 'No guidelines generated yet. Click "Regenerate All" to generate.'}
                          </pre>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="flex justify-end">
              <Button
                variant="primary"
                onClick={async () => {
                  if (!currentSession?.id) return;
                  await updateSession(currentSession.id, {
                    ai_agents_data: agents,
                    ai_agents_saved_at: new Date().toISOString(),
                  });
                  addToast('Agents saved!', 'success');
                }}
                disabled={agents.some(a => !a.usage_guidelines || a.usage_guidelines.length < 100) || loading}
              >
                Save Agents
              </Button>
            </div>
          </div>
        )}
      </Tabs>
    </div>
  );
};

