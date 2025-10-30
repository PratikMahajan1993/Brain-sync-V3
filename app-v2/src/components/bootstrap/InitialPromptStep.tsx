import { Lightbulb, Loader2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../../stores/useAuthStore';
import { useBootstrapStore } from '../../stores/useBootstrapStore';
import { useToastStore } from '../../stores/useToastStore';
import { Button } from '../ui/Button';
import { Label } from '../ui/Label';
import { Textarea } from '../ui/Textarea';

interface InitialPromptStepProps {
  onValidityChange: (isValid: boolean) => void;
}

export const InitialPromptStep: React.FC<InitialPromptStepProps> = ({ onValidityChange }) => {
  const { user } = useAuthStore();
  const {
    initialPrompt,
    setInitialPrompt,
    currentSession,
    createSession,
    updateSession,
    loading,
  } = useBootstrapStore();
  const { addToast } = useToastStore();

  const [localPrompt, setLocalPrompt] = useState(initialPrompt);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    // Check validity
    const isValid = localPrompt.trim().length >= 20;
    onValidityChange(isValid);
  }, [localPrompt, onValidityChange]);

  const handleAnalyze = async () => {
    if (!user || localPrompt.trim().length < 20) {
      addToast('Please provide a more detailed project description (at least 20 characters)', 'warning');
      return;
    }

    setAnalyzing(true);
    try {
      // Update store
      setInitialPrompt(localPrompt);

      // Create or update session
      if (!currentSession) {
        const session = await createSession(user.id, localPrompt);
        addToast('Session created! Processing your idea...', 'success');

        // Call AI analysis
        const { GeminiBootstrapClient } = await import('@shared/services/GeminiBootstrapClient');
        const analysis = await GeminiBootstrapClient.analyzeInitialPrompt(localPrompt);

        // Update session with analysis
        await updateSession(session.id, {
          gemini_initial_analysis: analysis,
          gemini_initial_response: analysis.summary,
        });

        addToast('AI analysis complete!', 'success');
      } else {
        // Update existing session
        await updateSession(currentSession.id, {
          initial_prompt: localPrompt,
          initial_prompt_timestamp: new Date().toISOString(),
        });

        addToast('Prompt updated!', 'success');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to analyze prompt';
      addToast(message, 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start space-x-3 p-4 bg-brand-500/10 border border-brand-500/20 rounded-lg">
        <Lightbulb className="w-5 h-5 text-brand-500 flex-shrink-0 mt-0.5" />
        <div>
          <h3 className="text-sm font-medium text-text mb-1">Describe Your Project Idea</h3>
          <p className="text-sm text-textMuted">
            Tell us about your project in a few sentences. What are you trying to build? What problem are you solving?
            Our AI will analyze your idea and help structure your project.
          </p>
        </div>
      </div>

      <div>
        <Label htmlFor="initial-prompt">Project Description *</Label>
        <Textarea
          id="initial-prompt"
          value={localPrompt}
          onChange={(e) => setLocalPrompt(e.target.value)}
          placeholder="Example: I want to build a mobile app that helps people track their daily water intake. It should send reminders, track progress over time, and provide health insights based on their hydration levels."
          rows={8}
          className="mt-1"
          disabled={analyzing || loading}
        />
        <p className="text-xs text-textMuted mt-1">
          Minimum 20 characters. Be as specific as possible - mention your goals, target audience, and key features.
        </p>
      </div>

      {currentSession?.gemini_initial_analysis && (
        <div className="p-4 bg-surface-2 border border-border rounded-lg space-y-3">
          <h3 className="text-sm font-semibold text-text">AI Analysis</h3>

          <div>
            <p className="text-xs font-medium text-textMuted mb-1">Project Type</p>
            <p className="text-sm text-text">{currentSession.gemini_initial_analysis.projectType}</p>
          </div>

          <div>
            <p className="text-xs font-medium text-textMuted mb-1">Domain</p>
            <p className="text-sm text-text">{currentSession.gemini_initial_analysis.domain}</p>
          </div>

          <div>
            <p className="text-xs font-medium text-textMuted mb-1">Complexity</p>
            <span
              className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${currentSession.gemini_initial_analysis.complexity === 'high'
                ? 'bg-danger/20 text-danger'
                : currentSession.gemini_initial_analysis.complexity === 'medium'
                  ? 'bg-warning/20 text-warning'
                  : 'bg-success/20 text-success'
                }`}
            >
              {currentSession.gemini_initial_analysis.complexity}
            </span>
          </div>

          <div>
            <p className="text-xs font-medium text-textMuted mb-1">Summary</p>
            <p className="text-sm text-text">{currentSession.gemini_initial_analysis.summary}</p>
          </div>

          <div>
            <p className="text-xs font-medium text-textMuted mb-2">Key Objectives</p>
            <ul className="space-y-1">
              {currentSession.gemini_initial_analysis.keyObjectives.map((obj, i) => (
                <li key={i} className="text-sm text-text flex items-start">
                  <span className="text-brand-500 mr-2">•</span>
                  {obj}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <Button
          variant="secondary"
          onClick={handleAnalyze}
          disabled={localPrompt.trim().length < 20 || analyzing || loading}
        >
          {analyzing ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Analyzing...
            </>
          ) : currentSession?.gemini_initial_analysis ? (
            'Re-analyze'
          ) : (
            'Analyze with AI'
          )}
        </Button>
      </div>
    </div>
  );
};

