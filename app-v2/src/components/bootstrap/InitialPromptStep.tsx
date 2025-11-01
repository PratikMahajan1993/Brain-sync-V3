import { Lightbulb, Loader2, Sparkles } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../../stores/useAuthStore';
import { useBootstrapStore } from '../../stores/useBootstrapStore';
import { useToastStore } from '../../stores/useToastStore';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Label } from '../ui/Label';
import { Select } from '../ui/Select';
import { Textarea } from '../ui/Textarea';

interface InitialPromptStepProps {
  onValidityChange: (isValid: boolean) => void;
}

interface GuidedQuestion {
  id: string;
  label: string;
  type: 'select' | 'textarea';
  options?: string[];
  placeholder?: string;
}

const GUIDED_QUESTIONS: GuidedQuestion[] = [
  {
    id: 'type',
    label: 'Project Type',
    type: 'select',
    options: ['Web Application', 'Mobile App', 'Desktop Software', 'SaaS Platform', 'API Service', 'Data Analysis Tool', 'Other']
  },
  {
    id: 'industry',
    label: 'Industry',
    type: 'select',
    options: ['Healthcare', 'Finance', 'Education', 'E-commerce', 'Manufacturing', 'Technology', 'Non-profit', 'Government', 'Other']
  },
  {
    id: 'teamSize',
    label: 'Team Size',
    type: 'select',
    options: ['Solo', '2-5 people', '6-10 people', '11-25 people', '25+ people']
  },
  {
    id: 'timeline',
    label: 'Timeline',
    type: 'select',
    options: ['1-3 months', '3-6 months', '6-12 months', '1-2 years', '2+ years']
  },
  {
    id: 'mainGoal',
    label: 'Primary Objective',
    type: 'textarea',
    placeholder: 'What is the main problem you want to solve or goal you want to achieve?'
  }
];

const EXAMPLE_PROMPTS = [
  "I want to create a high-end ERP system for managing hospital operations, including patient records, billing, and inventory management.",
  "Build a mobile app for food delivery that connects local restaurants with customers, with real-time tracking and payment integration.",
  "Develop a comprehensive learning management system for online education with video streaming, quizzes, and progress tracking.",
  "Create a financial planning platform for small businesses with budgeting, forecasting, and expense tracking capabilities."
];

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

  const [mode, setMode] = useState<'freeform' | 'guided'>('freeform');
  const [localPrompt, setLocalPrompt] = useState(initialPrompt);
  const [guidedAnswers, setGuidedAnswers] = useState<Record<string, string>>({});
  const [analyzing, setAnalyzing] = useState(false);
  const [showExamples, setShowExamples] = useState(false);

  useEffect(() => {
    // Check validity based on mode
    let isValid = false;
    if (mode === 'freeform') {
      isValid = localPrompt.trim().length >= 20;
    } else {
      // Guided mode: check if mainGoal is filled (minimum requirement)
      isValid = (guidedAnswers.mainGoal || '').trim().length >= 20;
    }
    onValidityChange(isValid);
  }, [localPrompt, guidedAnswers, mode, onValidityChange]);

  const synthesizeGuidedPrompt = (): string => {
    const parts = [
      `I want to create a ${guidedAnswers.type || 'project'}`,
      `in the ${guidedAnswers.industry || 'technology'} industry`,
      `with a team of ${guidedAnswers.teamSize || 'unknown size'}`,
      `over a timeline of ${guidedAnswers.timeline || 'unknown duration'}`,
      `. ${guidedAnswers.mainGoal || 'The main objective is to solve a specific problem.'}`
    ];
    return parts.join(' ');
  };

  const handleAnalyze = async () => {
    if (!user) {
      addToast('You must be signed in to analyze your prompt', 'error');
      return;
    }

    let finalPrompt = localPrompt;
    if (mode === 'guided') {
      finalPrompt = synthesizeGuidedPrompt();
      if (finalPrompt.length < 20) {
        addToast('Please fill in at least the Primary Objective field', 'warning');
        return;
      }
    }

    if (finalPrompt.trim().length < 20) {
      addToast('Please provide a more detailed project description (at least 20 characters)', 'warning');
      return;
    }

    if (finalPrompt.length > 1000) {
      addToast('Project description is too long (maximum 1000 characters)', 'warning');
      return;
    }

    setAnalyzing(true);
    try {
      // Update store
      setInitialPrompt(finalPrompt);

      // Create or update session
      if (!currentSession) {
        const session = await createSession(user.id, finalPrompt);
        addToast('Session created! Processing your idea...', 'success');

        // Call AI analysis
        const { GeminiBootstrapClient } = await import('@shared/services/GeminiBootstrapClient');
        const analysis = await GeminiBootstrapClient.analyzeInitialPrompt(finalPrompt, session.id);

        // Update session with analysis
        await updateSession(session.id, {
          gemini_initial_analysis: analysis,
          gemini_initial_response: analysis.summary,
        });

        addToast('AI analysis complete!', 'success');
      } else {
        // Update existing session
        await updateSession(currentSession.id, {
          initial_prompt: finalPrompt,
          initial_prompt_timestamp: new Date().toISOString(),
        });

        // Re-analyze if prompt changed
        const { GeminiBootstrapClient } = await import('@shared/services/GeminiBootstrapClient');
        const analysis = await GeminiBootstrapClient.analyzeInitialPrompt(finalPrompt, currentSession.id);

        await updateSession(currentSession.id, {
          gemini_initial_analysis: analysis,
          gemini_initial_response: analysis.summary,
        });

        addToast('Prompt updated and re-analyzed!', 'success');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to analyze prompt';
      addToast(message, 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleGuidedAnswerChange = (questionId: string, value: string) => {
    setGuidedAnswers(prev => ({ ...prev, [questionId]: value }));
  };

  const handleExampleClick = (example: string) => {
    setLocalPrompt(example);
    setShowExamples(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start space-x-3 p-4 bg-brand-500/10 border border-brand-500/20 rounded-lg">
        <Lightbulb className="w-5 h-5 text-brand-500 flex-shrink-0 mt-0.5" />
        <div>
          <h3 className="text-sm font-medium text-text mb-1">Describe Your Project Idea</h3>
          <p className="text-sm text-textMuted">
            Choose how you'd like to describe your project - write it freely or answer guided questions.
            Our AI will analyze your idea and help structure your project.
          </p>
        </div>
      </div>

      {/* Mode Toggle */}
      <div className="flex items-center space-x-2 p-1 bg-surface-2 rounded-lg">
        <button
          onClick={() => setMode('freeform')}
          className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            mode === 'freeform'
              ? 'bg-brand-500 text-white'
              : 'text-textMuted hover:text-text'
          }`}
        >
          Freeform
        </button>
        <button
          onClick={() => setMode('guided')}
          className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            mode === 'guided'
              ? 'bg-brand-500 text-white'
              : 'text-textMuted hover:text-text'
          }`}
        >
          Guided
        </button>
      </div>

      {/* Freeform Mode */}
      {mode === 'freeform' && (
        <div className="space-y-4">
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

          {/* Examples */}
          <div>
            <button
              onClick={() => setShowExamples(!showExamples)}
              className="text-sm text-brand-500 hover:text-brand-400 flex items-center"
            >
              <Sparkles className="w-4 h-4 mr-1" />
              {showExamples ? 'Hide' : 'Show'} example prompts
            </button>
            {showExamples && (
              <div className="mt-2 space-y-2">
                {EXAMPLE_PROMPTS.map((example, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleExampleClick(example)}
                    className="block w-full text-left p-3 bg-surface-2 hover:bg-surface rounded-lg text-sm text-textMuted hover:text-text transition-colors"
                  >
                    {example}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Guided Mode */}
      {mode === 'guided' && (
        <div className="space-y-4">
          {GUIDED_QUESTIONS.map((question) => (
            <div key={question.id}>
              <Label htmlFor={`guided-${question.id}`}>{question.label} *</Label>
              {question.type === 'select' ? (
                <Select
                  id={`guided-${question.id}`}
                  value={guidedAnswers[question.id] || ''}
                  onChange={(e) => handleGuidedAnswerChange(question.id, e.target.value)}
                  options={[
                    { value: '', label: `Select ${question.label}` },
                    ...(question.options || []).map(opt => ({ value: opt, label: opt }))
                  ]}
                  className="mt-1"
                  disabled={analyzing || loading}
                />
              ) : (
                <Textarea
                  id={`guided-${question.id}`}
                  value={guidedAnswers[question.id] || ''}
                  onChange={(e) => handleGuidedAnswerChange(question.id, e.target.value)}
                  placeholder={question.placeholder}
                  rows={3}
                  className="mt-1"
                  disabled={analyzing || loading}
                />
              )}
            </div>
          ))}

          {/* Preview */}
          {Object.keys(guidedAnswers).length > 0 && (
            <div className="p-4 bg-surface-2 border border-border rounded-lg">
              <h4 className="text-sm font-medium text-text mb-2">Generated Description:</h4>
              <p className="text-sm text-textMuted italic">{synthesizeGuidedPrompt()}</p>
            </div>
          )}
        </div>
      )}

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
          variant="primary"
          onClick={handleAnalyze}
          disabled={
            (mode === 'freeform' ? localPrompt.trim().length < 20 : (guidedAnswers.mainGoal || '').trim().length < 20) ||
            analyzing ||
            loading
          }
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

