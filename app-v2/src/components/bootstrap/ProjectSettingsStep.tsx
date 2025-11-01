import { Loader2, Plus, Sparkles, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useBootstrapStore } from '../../stores/useBootstrapStore';
import { useToastStore } from '../../stores/useToastStore';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Label } from '../ui/Label';
import { Textarea } from '../ui/Textarea';

interface ProjectSettingsStepProps {
  onValidityChange: (isValid: boolean) => void;
}

export const ProjectSettingsStep: React.FC<ProjectSettingsStepProps> = ({ onValidityChange }) => {
  const {
    projectName,
    projectDescription,
    missionStatement,
    highLevelGoals,
    setProjectSettings,
    currentSession,
    updateSession,
    loading,
  } = useBootstrapStore();
  const { addToast } = useToastStore();

  const [localName, setLocalName] = useState(projectName);
  const [localDescription, setLocalDescription] = useState(projectDescription);
  const [localMission, setLocalMission] = useState(missionStatement);
  const [localGoals, setLocalGoals] = useState<string[]>(
    highLevelGoals.length > 0 ? highLevelGoals : ['']
  );
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    // Check validity
    const isValid =
      localName.trim().length >= 3 &&
      localDescription.trim().length >= 10 &&
      localMission.trim().length >= 10 &&
      localGoals.filter((g) => g.trim().length > 0).length >= 1;
    onValidityChange(isValid);
  }, [localName, localDescription, localMission, localGoals, onValidityChange]);

  const handleGenerateSuggestions = async () => {
    if (!currentSession) {
      addToast('Please complete the initial prompt step first', 'warning');
      return;
    }

    setGenerating(true);
    try {
      const { GeminiBootstrapClient } = await import('@shared/services/GeminiBootstrapClient');
      if (!currentSession.gemini_initial_analysis) {
        addToast('Please complete the initial prompt analysis first', 'warning');
        return;
      }
      const suggestions = await GeminiBootstrapClient.generateProjectSettings(
        currentSession.gemini_initial_analysis,
        currentSession.id
      );

      // Populate fields with suggestions
      setLocalName(suggestions.suggestedName);
      setLocalDescription(suggestions.suggestedDescription);
      setLocalMission(suggestions.missionStatement);
      setLocalGoals(suggestions.highLevelGoals);

      // Update session
      await updateSession(currentSession.id, {
        project_settings_gemini_suggestions: suggestions,
      });

      addToast('AI suggestions generated!', 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate suggestions';
      addToast(message, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!currentSession) return;

    try {
      // Update store
      setProjectSettings({
        name: localName.trim(),
        description: localDescription.trim(),
        mission: localMission.trim(),
        goals: localGoals.filter((g) => g.trim().length > 0),
      });

      // Update session
      await updateSession(currentSession.id, {
        project_name: localName.trim(),
        project_description: localDescription.trim(),
        mission_statement: localMission.trim(),
        high_level_goals: localGoals.filter((g) => g.trim().length > 0),
        project_settings_saved_at: new Date().toISOString(),
        current_step: 2,
      });

      addToast('Project settings saved!', 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save settings';
      addToast(message, 'error');
    }
  };

  const addGoal = () => {
    setLocalGoals([...localGoals, '']);
  };

  const removeGoal = (index: number) => {
    setLocalGoals(localGoals.filter((_, i) => i !== index));
  };

  const updateGoal = (index: number, value: string) => {
    const updated = [...localGoals];
    updated[index] = value;
    setLocalGoals(updated);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-text">Project Settings</h3>
          <p className="text-sm text-textMuted">Define your project's core details</p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={handleGenerateSuggestions}
          disabled={generating || loading || !currentSession}
        >
          {generating ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 mr-2" />
              AI Suggestions
            </>
          )}
        </Button>
      </div>

      <div>
        <Label htmlFor="project-name">Project Name *</Label>
        <Input
          id="project-name"
          value={localName}
          onChange={(e) => setLocalName(e.target.value)}
          placeholder="My Awesome Project"
          className="mt-1"
          disabled={generating || loading}
        />
        <p className="text-xs text-textMuted mt-1">Minimum 3 characters</p>
      </div>

      <div>
        <Label htmlFor="project-description">Project Description *</Label>
        <Textarea
          id="project-description"
          value={localDescription}
          onChange={(e) => setLocalDescription(e.target.value)}
          placeholder="A brief overview of what this project is about..."
          rows={4}
          className="mt-1"
          disabled={generating || loading}
        />
        <p className="text-xs text-textMuted mt-1">Minimum 10 characters</p>
      </div>

      <div>
        <Label htmlFor="mission-statement">Mission Statement *</Label>
        <Textarea
          id="mission-statement"
          value={localMission}
          onChange={(e) => setLocalMission(e.target.value)}
          placeholder="What is the core purpose of this project?"
          rows={3}
          className="mt-1"
          disabled={generating || loading}
        />
        <p className="text-xs text-textMuted mt-1">Minimum 10 characters</p>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <Label>High-Level Goals *</Label>
          <Button variant="ghost" size="sm" onClick={addGoal} disabled={generating || loading}>
            <Plus className="w-4 h-4 mr-1" />
            Add Goal
          </Button>
        </div>

        <div className="space-y-2">
          {localGoals.map((goal, index) => (
            <div key={index} className="flex items-center space-x-2">
              <Input
                value={goal}
                onChange={(e) => updateGoal(index, e.target.value)}
                placeholder={`Goal ${index + 1}`}
                disabled={generating || loading}
                className="flex-1"
              />
              {localGoals.length > 1 && (
                <button
                  onClick={() => removeGoal(index)}
                  className="text-textMuted hover:text-danger transition-colors p-2"
                  disabled={generating || loading}
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
        <p className="text-xs text-textMuted mt-1">Add at least one goal</p>
      </div>

      <div className="flex justify-end">
        <Button
          variant="secondary"
          onClick={handleSave}
          disabled={
            localName.trim().length < 3 ||
            localDescription.trim().length < 10 ||
            localMission.trim().length < 10 ||
            localGoals.filter((g) => g.trim().length > 0).length < 1 ||
            generating ||
            loading
          }
        >
          Save Settings
        </Button>
      </div>
    </div>
  );
};

