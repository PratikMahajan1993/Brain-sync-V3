import { CheckCircle, Edit3, FileText, Loader2, Rocket, Settings, User } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../../stores/useAuthStore';
import { useBootstrapStore } from '../../stores/useBootstrapStore';
import { useProjectStore } from '../../stores/useProjectStore';
import { useToastStore } from '../../stores/useToastStore';
import { Button } from '../ui/Button';
import { Card, CardContent, CardHeader } from '../ui/Card';

interface FinalReviewStepProps {
  onValidityChange: (isValid: boolean) => void;
  onComplete: (projectId: string) => void;
}

export const FinalReviewStep: React.FC<FinalReviewStepProps> = ({
  onValidityChange,
  onComplete,
}) => {
  const { user } = useAuthStore();
  const {
    currentSession,
    updateSession,
    loading,
  } = useBootstrapStore();
  const { refreshProjects } = useProjectStore();
  const { addToast } = useToastStore();

  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Always valid for review step
  useEffect(() => {
    onValidityChange(true);
  }, [onValidityChange]);

  const handleCreateProject = async () => {
    if (!currentSession?.id || !user) return;

    setIsCreating(true);
    setError(null);

    try {
      const { SynapseBootstrapService } = await import('@shared/services/SynapseBootstrapService');

      // Create project from session
      const result = await SynapseBootstrapService.bootstrapProjectFromSession(
        currentSession.id,
        user.id
      );

      // Mark session as completed
      await updateSession(currentSession.id, {
        session_status: 'completed',
        created_project_id: result.createdProjectId,
        confirmed_at: new Date().toISOString(),
      });

      // Refresh projects list
      await refreshProjects(user.id);

      addToast('Project created successfully!', 'success');
      onComplete(result.createdProjectId);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create project';
      setError(message);
      addToast(message, 'error');
    } finally {
      setIsCreating(false);
    }
  };

  if (!currentSession) {
    return (
      <div className="text-center py-12">
        <p className="text-textMuted">No session data available.</p>
      </div>
    );
  }

  const knowledgeFiles = (currentSession.knowledge_files_data || []) as any[];
  const aiAgents = (currentSession.ai_agents_data || []) as any[];

  return (
    <div className="space-y-6">
      <div className="text-center">
        <Rocket className="w-12 h-12 text-brand-500 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-text mb-2">Final Review</h3>
        <p className="text-textMuted">
          Review your project configuration and create your project.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-danger/10 border border-danger/30 rounded-lg">
          <p className="text-sm text-danger">{error}</p>
        </div>
      )}

      {/* Project Settings Summary */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Settings className="w-5 h-5 text-brand-500" />
              <h4 className="font-semibold text-text">Project Settings</h4>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                // TODO: Navigate back to step 2
                addToast('Navigate to Step 2 to edit', 'info');
              }}
            >
              <Edit3 className="w-4 h-4 mr-1" />
              Edit
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <p className="text-xs font-medium text-textMuted mb-1">Project Name</p>
            <p className="text-sm text-text">{currentSession.project_name || 'Not set'}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-textMuted mb-1">Description</p>
            <p className="text-sm text-text">{currentSession.project_description || 'Not set'}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-textMuted mb-1">Mission Statement</p>
            <p className="text-sm text-text">{currentSession.mission_statement || 'Not set'}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-textMuted mb-1">Goals</p>
            <ul className="space-y-1">
              {(currentSession.high_level_goals || []).map((goal, i) => (
                <li key={i} className="text-sm text-text flex items-start">
                  <span className="text-brand-500 mr-2">•</span>
                  {goal}
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* Knowledge Files Summary */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <FileText className="w-5 h-5 text-brand-500" />
              <h4 className="font-semibold text-text">Knowledge Files ({knowledgeFiles.length})</h4>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                addToast('Navigate to Step 3 to edit', 'info');
              }}
            >
              <Edit3 className="w-4 h-4 mr-1" />
              Edit
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {knowledgeFiles.length === 0 ? (
            <p className="text-sm text-textMuted">No knowledge files</p>
          ) : (
            <div className="space-y-2">
              {knowledgeFiles.map((file, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-2 bg-surface-2 rounded-lg"
                >
                  <div>
                    <p className="text-sm font-medium text-text">{file.title}</p>
                    <p className="text-xs text-textMuted">{file.category}</p>
                  </div>
                  {file.currentContent && typeof file.currentContent === 'string' &&
                   file.currentContent.length > 200 && (
                    <CheckCircle className="w-4 h-4 text-success" />
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* AI Agents Summary */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <User className="w-5 h-5 text-brand-500" />
              <h4 className="font-semibold text-text">AI Agents ({aiAgents.length})</h4>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                addToast('Navigate to Step 7 to edit', 'info');
              }}
            >
              <Edit3 className="w-4 h-4 mr-1" />
              Edit
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {aiAgents.length === 0 ? (
            <p className="text-sm text-textMuted">No AI agents configured</p>
          ) : (
            <div className="space-y-2">
              {aiAgents.map((agent, index) => (
                <div
                  key={index}
                  className="p-3 bg-surface-2 rounded-lg"
                >
                  <p className="text-sm font-medium text-text mb-1">{agent.name}</p>
                  <p className="text-xs text-textMuted mb-2">{agent.description}</p>
                  <div className="flex flex-wrap gap-1">
                    {agent.capabilities?.slice(0, 3).map((cap: string, i: number) => (
                      <span
                        key={i}
                        className="text-xs text-textMuted bg-surface px-2 py-0.5 rounded"
                      >
                        {cap}
                      </span>
                    ))}
                    {agent.capabilities && agent.capabilities.length > 3 && (
                      <span className="text-xs text-textMuted">
                        +{agent.capabilities.length - 3} more
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Project Button */}
      <div className="flex justify-end pt-4 border-t border-border">
        <Button
          variant="primary"
          size="lg"
          onClick={handleCreateProject}
          disabled={isCreating || loading || !user}
        >
          {isCreating ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Creating Project...
            </>
          ) : (
            <>
              <Rocket className="w-5 h-5 mr-2" />
              Create Project
            </>
          )}
        </Button>
      </div>
    </div>
  );
};

