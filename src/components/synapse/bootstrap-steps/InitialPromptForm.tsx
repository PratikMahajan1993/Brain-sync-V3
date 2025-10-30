import React, { useEffect, useState } from 'react';
import { BootstrapSessionService } from '../../../services/BootstrapSessionService';
import { GeminiBootstrapClient } from '../../../services/GeminiBootstrapClient';
import type { InitialAnalysis } from '../../../types/bootstrap';

interface InitialPromptFormProps {
  sessionId: string;
  initialPrompt?: string;
  onAnalysisComplete: (analysis: InitialAnalysis) => void;
  onNext: () => void;
  onBack?: () => void;
  isAnalysisComplete?: boolean;
}

interface GuidedQuestion {
  id: string;
  label: string;
  type: 'select' | 'text' | 'textarea' | 'number';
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

export const InitialPromptForm: React.FC<InitialPromptFormProps> = ({
  sessionId,
  initialPrompt = '',
  onAnalysisComplete,
  onNext,
  onBack,
  isAnalysisComplete = false
}) => {
  const [mode, setMode] = useState<'freeform' | 'guided'>('freeform');
  const [prompt, setPrompt] = useState(initialPrompt);
  const [guidedAnswers, setGuidedAnswers] = useState<Record<string, string>>({});
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showExamples, setShowExamples] = useState(false);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [analysis, setAnalysis] = useState<InitialAnalysis | null>(null);

  // Load saved prompt when navigating back to this step
  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      setPrompt(initialPrompt);
    }
  }, [initialPrompt]);

  const examplePrompts = [
    "I want to create a high-end ERP system for managing hospital operations, including patient records, billing, and inventory management.",
    "Build a mobile app for food delivery that connects local restaurants with customers, with real-time tracking and payment integration.",
    "Develop a comprehensive learning management system for online education with video streaming, quizzes, and progress tracking.",
    "Create a financial planning platform for small businesses with budgeting, forecasting, and expense tracking capabilities."
  ];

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
    let finalPrompt = prompt;

    if (mode === 'guided') {
      finalPrompt = synthesizeGuidedPrompt();
    }

    if (!finalPrompt.trim() || finalPrompt.length < 20) {
      setError('Please provide a more detailed project description (at least 20 characters)');
      return;
    }

    if (finalPrompt.length > 1000) {
      setError('Project description is too long (maximum 1000 characters)');
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      const analysisResult = await GeminiBootstrapClient.analyzeInitialPrompt(finalPrompt, sessionId);

      // Save to session
      await BootstrapSessionService.saveStep1Data(sessionId, analysisResult, JSON.stringify(analysisResult), finalPrompt);

      setAnalysis(analysisResult);
      setShowAnalysis(true);
      onAnalysisComplete(analysisResult);
    } catch (err) {
      console.error('Error analyzing prompt:', err);
      setError('Failed to analyze project prompt. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleExampleClick = (example: string) => {
    setPrompt(example);
    setShowExamples(false);
  };

  const handleGuidedAnswerChange = (questionId: string, value: string) => {
    setGuidedAnswers(prev => ({ ...prev, [questionId]: value }));
  };

  const renderGuidedForm = () => (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Guided Project Setup</h3>
        <p className="text-gray-600">Answer a few questions to help us understand your project better.</p>
      </div>

      <div className="space-y-4">
        {GUIDED_QUESTIONS.map((question) => (
          <div key={question.id}>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {question.label}
            </label>
            {question.type === 'select' ? (
              <select
                value={guidedAnswers[question.id] || ''}
                onChange={(e) => handleGuidedAnswerChange(question.id, e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Select {question.label}</option>
                {question.options?.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            ) : question.type === 'textarea' ? (
              <textarea
                value={guidedAnswers[question.id] || ''}
                onChange={(e) => handleGuidedAnswerChange(question.id, e.target.value)}
                placeholder={question.placeholder}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
              />
            ) : (
              <input
                type={question.type}
                value={guidedAnswers[question.id] || ''}
                onChange={(e) => handleGuidedAnswerChange(question.id, e.target.value)}
                placeholder={question.placeholder}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            )}
          </div>
        ))}
      </div>

      {/* Preview */}
      {Object.keys(guidedAnswers).length > 0 && (
        <div className="bg-gray-50 rounded-lg p-4">
          <h4 className="text-sm font-medium text-gray-700 mb-2">Generated Description:</h4>
          <p className="text-sm text-gray-600 italic">{synthesizeGuidedPrompt()}</p>
        </div>
      )}
    </div>
  );

  const renderAnalysisPreview = () => {
    if (!analysis) return null;

    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-green-800">Project Analysis Complete</h3>
          <button
            onClick={() => setShowAnalysis(!showAnalysis)}
            className="text-sm text-green-600 hover:text-green-800"
          >
            {showAnalysis ? 'Hide Details' : 'Show Details'}
          </button>
        </div>

        {showAnalysis && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h4 className="text-sm font-medium text-green-700">Project Type</h4>
                <p className="text-sm text-green-600">{analysis.projectType}</p>
              </div>
              <div>
                <h4 className="text-sm font-medium text-green-700">Domain</h4>
                <p className="text-sm text-green-600">{analysis.domain}</p>
              </div>
              <div>
                <h4 className="text-sm font-medium text-green-700">Complexity</h4>
                <p className="text-sm text-green-600 capitalize">{analysis.complexity}</p>
              </div>
              <div>
                <h4 className="text-sm font-medium text-green-700">Suggested Name</h4>
                <p className="text-sm text-green-600">{analysis.suggestedProjectName}</p>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-medium text-green-700 mb-2">Key Objectives</h4>
              <ul className="text-sm text-green-600 space-y-1">
                {analysis.keyObjectives.map((objective, index) => (
                  <li key={index}>• {objective}</li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-medium text-green-700 mb-2">Recommended Knowledge Areas</h4>
              <div className="flex flex-wrap gap-2">
                {analysis.recommendedKnowledgeAreas.map((area, index) => (
                  <span key={index} className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">
                    {area}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-sm font-medium text-green-700 mb-2">Summary</h4>
              <p className="text-sm text-green-600">{analysis.summary}</p>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Describe Your Project</h2>
        <p className="text-gray-600">
          Tell us about your project idea in natural language. We'll analyze it and help you create a comprehensive project structure.
        </p>
      </div>

      {/* Mode Toggle */}
      <div className="flex justify-center">
        <div className="bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setMode('freeform')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${mode === 'freeform'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
              }`}
          >
            Freeform
          </button>
          <button
            onClick={() => setMode('guided')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${mode === 'guided'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
              }`}
          >
            Guided
          </button>
        </div>
      </div>

      {/* Analysis Preview */}
      {analysis && renderAnalysisPreview()}

      {/* Form Content */}
      {mode === 'guided' ? (
        renderGuidedForm()
      ) : (
        <div className="space-y-4">
          <div>
            <label htmlFor="project-prompt" className="block text-sm font-medium text-gray-700 mb-2">
              Project Description
            </label>
            <textarea
              id="project-prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe your project in natural language. Include:
- What you're building or working on
- The main problem you're solving
- Key objectives or deliverables
- Any specific constraints or requirements

Example: I want to create a high-end ERP system for managing hospital operations..."
              rows={8}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
              disabled={isAnalyzing}
            />
            <div className="flex justify-between items-center mt-2">
              <div className="text-sm text-gray-500">
                {prompt.length}/1000 characters
              </div>
              <button
                type="button"
                onClick={() => setShowExamples(!showExamples)}
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                {showExamples ? 'Hide' : 'Show'} Examples
              </button>
            </div>
          </div>

          {/* Examples */}
          {showExamples && (
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="text-sm font-medium text-gray-700 mb-3">Example Project Descriptions</h4>
              <div className="space-y-2">
                {examplePrompts.map((example, index) => (
                  <button
                    key={index}
                    onClick={() => handleExampleClick(example)}
                    className="block w-full text-left p-3 bg-white rounded border hover:border-blue-300 hover:bg-blue-50 transition-colors"
                  >
                    <div className="text-sm text-gray-800">{example}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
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

      {/* Buttons */}
      <div className="flex justify-center space-x-4">
        {onBack && (
          <button
            onClick={onBack}
            className="px-6 py-3 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
          >
            Back
          </button>
        )}

        <button
          onClick={handleAnalyze}
          disabled={isAnalyzing || (!prompt.trim() && mode === 'freeform') || (mode === 'guided' && Object.keys(guidedAnswers).length === 0)}
          className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center"
        >
          {isAnalyzing ? (
            <>
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Analyzing...
            </>
          ) : (
            <>
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
              Analyze Project
            </>
          )}
        </button>

        {isAnalysisComplete && (
          <button
            onClick={onNext}
            className="px-8 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
            Next: Project Settings
          </button>
        )}
      </div>

      {/* Tips */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="text-sm font-medium text-blue-800 mb-2">Tips for a Great Project Description</h4>
        <ul className="text-sm text-blue-700 space-y-1">
          <li>• Be specific about what you're building</li>
          <li>• Mention the target audience or users</li>
          <li>• Include any technical requirements or constraints</li>
          <li>• Describe the main problem you're solving</li>
          <li>• Mention key features or capabilities</li>
        </ul>
      </div>
    </div>
  );
};
