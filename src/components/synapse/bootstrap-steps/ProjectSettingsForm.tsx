import { AlertTriangle, ArrowDown, ArrowUp, Calendar, Plus, Users, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAutoSave } from '../../../hooks/useAutoSave';
import { BootstrapSessionService } from '../../../services/BootstrapSessionService';
import { GeminiBootstrapClient } from '../../../services/GeminiBootstrapClient';
import type { GoalPriority, InitialAnalysis, ProjectMetadata, ProjectSettingsSuggestions } from '../../../types/bootstrap';

interface ProjectSettingsFormProps {
  sessionId: string;
  analysis: InitialAnalysis;
  initialData?: {
    projectName?: string;
    projectDescription?: string;
    missionStatement?: string;
    highLevelGoals?: string[];
    metadata?: ProjectMetadata;
    goalPriorities?: GoalPriority[];
  };
  onNext: () => void;
  onBack: () => void;
}

export const ProjectSettingsForm: React.FC<ProjectSettingsFormProps> = ({
  sessionId,
  analysis,
  initialData,
  onNext,
  onBack
}) => {
  const [projectName, setProjectName] = useState(initialData?.projectName || '');
  const [projectDescription, setProjectDescription] = useState(initialData?.projectDescription || '');
  const [missionStatement, setMissionStatement] = useState(initialData?.missionStatement || '');
  const [highLevelGoals, setHighLevelGoals] = useState<string[]>(initialData?.highLevelGoals || ['']);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<ProjectSettingsSuggestions | null>(null);

  // New metadata fields
  const [timeline, setTimeline] = useState(initialData?.metadata?.timeline || '');
  const [stakeholders, setStakeholders] = useState<string[]>(initialData?.metadata?.stakeholders || ['']);
  const [constraints, setConstraints] = useState<string[]>(initialData?.metadata?.constraints || ['']);
  const [branding, setBranding] = useState(initialData?.metadata?.branding || {
    primaryColor: '',
    secondaryColor: '',
    logo: ''
  });

  // Goal priorities with drag-and-drop
  const [goalPriorities, setGoalPriorities] = useState<GoalPriority[]>(
    initialData?.goalPriorities || highLevelGoals.map((goal, index) => ({
      goal,
      priority: 3, // Default medium priority
      order: index
    }))
  );

  // Auto-save functionality
  const formData = {
    projectName,
    projectDescription,
    missionStatement,
    highLevelGoals,
    metadata: { timeline, stakeholders, constraints, branding },
    goalPriorities
  };

  const { isSaving } = useAutoSave(formData, {
    onSave: async (data) => {
      try {
        await BootstrapSessionService.saveStep2Data(
          sessionId,
          data.projectName.trim(),
          data.projectDescription.trim(),
          data.missionStatement.trim(),
          data.highLevelGoals.filter(g => g.trim()),
          suggestions || {
            suggestedName: data.projectName,
            suggestedDescription: data.projectDescription,
            missionStatement: data.missionStatement,
            highLevelGoals: data.highLevelGoals.filter(g => g.trim())
          }
        );

        // Save metadata and goal priorities
        await BootstrapSessionService.saveProjectMetadata(sessionId, data.metadata);
        await BootstrapSessionService.saveGoalPriorities(sessionId, data.goalPriorities);
      } catch (error) {
        console.error('Auto-save failed:', error);
      }
    },
    // Using default delay of 60 seconds (1 minute)
  });

  // Generate suggestions on mount if fields are empty AND no initial data
  useEffect(() => {
    const hasEmptyFields = !projectName.trim() && !projectDescription.trim() &&
      !missionStatement.trim() && highLevelGoals.every(g => !g.trim());

    const hasInitialData = initialData && (
      initialData.projectName?.trim() ||
      initialData.projectDescription?.trim() ||
      initialData.missionStatement?.trim() ||
      (initialData.highLevelGoals && initialData.highLevelGoals.some(g => g.trim()))
    );

    if (hasEmptyFields && analysis && !hasInitialData) {
      // First try to populate from analysis data
      if (analysis.suggestedProjectName) {
        setProjectName(analysis.suggestedProjectName);
        setProjectDescription(`A ${analysis.projectType.toLowerCase()} project focused on ${analysis.domain.toLowerCase()}`);
        setMissionStatement(`To create a comprehensive ${analysis.projectType.toLowerCase()} solution that addresses ${analysis.keyObjectives.join(', ').toLowerCase()}`);
        setHighLevelGoals(analysis.keyObjectives);

        // Update goal priorities with analysis data
        setGoalPriorities(analysis.keyObjectives.map((goal, index) => ({
          goal,
          priority: 3,
          order: index
        })));
      } else {
        // If no analysis data, generate suggestions via Gemini
        generateSuggestions();
      }
    }
  }, [analysis]);

  const generateSuggestions = async () => {
    setIsGenerating(true);
    setError(null);

    try {
      const suggestions = await GeminiBootstrapClient.generateProjectSettings(analysis, sessionId);
      setSuggestions(suggestions);

      // Pre-populate fields with suggestions
      setProjectName(suggestions.suggestedName);
      setProjectDescription(suggestions.suggestedDescription);
      setMissionStatement(suggestions.missionStatement);
      setHighLevelGoals(suggestions.highLevelGoals);
    } catch (err) {
      console.error('Error generating suggestions:', err);
      setError('Failed to generate project settings suggestions. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  // Goal management functions
  const addGoal = () => {
    const newGoal = '';
    setHighLevelGoals([...highLevelGoals, newGoal]);
    setGoalPriorities([...goalPriorities, {
      goal: newGoal,
      priority: 3,
      order: goalPriorities.length
    }]);
  };

  const updateGoal = (index: number, value: string) => {
    const updated = [...highLevelGoals];
    updated[index] = value;
    setHighLevelGoals(updated);

    // Update corresponding goal priority
    const updatedPriorities = [...goalPriorities];
    updatedPriorities[index] = { ...updatedPriorities[index], goal: value };
    setGoalPriorities(updatedPriorities);
  };

  const removeGoal = (index: number) => {
    if (highLevelGoals.length > 1) {
      const updatedGoals = highLevelGoals.filter((_, i) => i !== index);
      setHighLevelGoals(updatedGoals);

      const updatedPriorities = goalPriorities.filter((_, i) => i !== index);
      // Reorder priorities
      const reorderedPriorities = updatedPriorities.map((gp, i) => ({ ...gp, order: i }));
      setGoalPriorities(reorderedPriorities);
    }
  };

  const updateGoalPriority = (index: number, priority: number) => {
    const updated = [...goalPriorities];
    updated[index] = { ...updated[index], priority };
    setGoalPriorities(updated);
  };

  // Move goal up or down
  const moveGoal = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;

    if (newIndex < 0 || newIndex >= goalPriorities.length) return;

    const items = [...goalPriorities];
    const [movedItem] = items.splice(index, 1);
    items.splice(newIndex, 0, movedItem);

    // Update order values
    const updatedItems = items.map((item, i) => ({ ...item, order: i }));
    setGoalPriorities(updatedItems);

    // Update highLevelGoals to match
    const updatedGoals = updatedItems.map(item => item.goal);
    setHighLevelGoals(updatedGoals);
  };

  // Metadata management functions
  const addStakeholder = () => {
    setStakeholders([...stakeholders, '']);
  };

  const updateStakeholder = (index: number, value: string) => {
    const updated = [...stakeholders];
    updated[index] = value;
    setStakeholders(updated);
  };

  const removeStakeholder = (index: number) => {
    const updated = stakeholders.filter((_, i) => i !== index);
    setStakeholders(updated);
  };

  const addConstraint = () => {
    setConstraints([...constraints, '']);
  };

  const updateConstraint = (index: number, value: string) => {
    const updated = [...constraints];
    updated[index] = value;
    setConstraints(updated);
  };

  const removeConstraint = (index: number) => {
    const updated = constraints.filter((_, i) => i !== index);
    setConstraints(updated);
  };

  const updateBranding = (field: keyof typeof branding, value: string) => {
    setBranding({ ...branding, [field]: value });
  };

  const handleNext = async () => {
    // Validation
    if (!projectName.trim()) {
      setError('Project name is required');
      return;
    }
    if (!missionStatement.trim()) {
      setError('Mission statement is required');
      return;
    }
    if (highLevelGoals.filter(g => g.trim()).length === 0) {
      setError('At least one goal is required');
      return;
    }

    try {
      // Save main project settings
      await BootstrapSessionService.saveStep2Data(
        sessionId,
        projectName.trim(),
        projectDescription.trim(),
        missionStatement.trim(),
        highLevelGoals.filter(g => g.trim()),
        suggestions || {
          suggestedName: projectName,
          suggestedDescription: projectDescription,
          missionStatement,
          highLevelGoals: highLevelGoals.filter(g => g.trim())
        }
      );

      // Save metadata
      const metadata: ProjectMetadata = {
        timeline: timeline.trim() || undefined,
        stakeholders: stakeholders.filter(s => s.trim()),
        constraints: constraints.filter(c => c.trim()),
        branding: Object.values(branding).some(v => v.trim()) ? branding : undefined
      };
      await BootstrapSessionService.saveProjectMetadata(sessionId, metadata);

      // Save goal priorities
      const filteredPriorities = goalPriorities.filter(gp => gp.goal.trim());
      await BootstrapSessionService.saveGoalPriorities(sessionId, filteredPriorities);

      onNext();
    } catch (err) {
      console.error('Error saving step 2 data:', err);
      setError('Failed to save project settings. Please try again.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Project Settings</h2>
        <p className="text-gray-600">
          Define your project's core mission, goals, and objectives based on your project analysis.
        </p>
      </div>

      {/* Project Analysis Summary */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h3 className="text-sm font-medium text-gray-700 mb-2 text-left">Project Analysis Summary</h3>
        <div className="text-sm text-gray-600 text-left">
          <p><strong>Type:</strong> {analysis.projectType}</p>
          <p><strong>Domain:</strong> {analysis.domain}</p>
          <p><strong>Complexity:</strong> {analysis.complexity}</p>
          <p><strong>Summary:</strong> {analysis.summary}</p>
        </div>
        <div className="mt-3">
          <button
            type="button"
            onClick={generateSuggestions}
            disabled={isGenerating}
            className="text-sm text-blue-600 hover:text-blue-800 font-medium transition-colors flex items-center"
          >
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            {isGenerating ? 'Generating...' : 'Generate AI Suggestions'}
          </button>
        </div>
      </div>

      {/* Form Fields */}
      <div className="space-y-6">
        {/* Project Name */}
        <div>
          <label htmlFor="project-name" className="block text-sm font-medium text-gray-700 mb-2">
            Project Name *
          </label>
          <input
            id="project-name"
            type="text"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            placeholder="Enter project name"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            disabled={isGenerating}
          />
        </div>

        {/* Project Description */}
        <div>
          <label htmlFor="project-description" className="block text-sm font-medium text-gray-700 mb-2">
            Project Description
          </label>
          <textarea
            id="project-description"
            value={projectDescription}
            onChange={(e) => setProjectDescription(e.target.value)}
            placeholder="Brief description of your project"
            rows={3}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
            disabled={isGenerating}
          />
        </div>

        {/* Mission Statement */}
        <div>
          <label htmlFor="mission-statement" className="block text-sm font-medium text-gray-700 mb-2">
            Mission Statement *
          </label>
          <textarea
            id="mission-statement"
            value={missionStatement}
            onChange={(e) => setMissionStatement(e.target.value)}
            placeholder="Clear, actionable mission statement for your project"
            rows={4}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
            disabled={isGenerating}
          />
        </div>

        {/* High-Level Goals with Reordering */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            High-Level Goals * (Use arrows to reorder, set priorities)
          </label>
          <div className="space-y-3">
            {goalPriorities.map((goalPriority, index) => (
              <div
                key={index}
                className="flex items-center space-x-2 p-3 rounded-lg border bg-white border-gray-200"
              >
                {/* Move buttons */}
                <div className="flex flex-col space-y-1">
                  <button
                    type="button"
                    onClick={() => moveGoal(index, 'up')}
                    disabled={index === 0 || isGenerating}
                    className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    title="Move up"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveGoal(index, 'down')}
                    disabled={index === goalPriorities.length - 1 || isGenerating}
                    className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    title="Move down"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                </div>

                {/* Goal input */}
                <input
                  type="text"
                  value={goalPriority.goal}
                  onChange={(e) => updateGoal(index, e.target.value)}
                  placeholder={`Goal ${index + 1}...`}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={isGenerating}
                />

                {/* Priority selector */}
                <select
                  value={goalPriority.priority}
                  onChange={(e) => updateGoalPriority(index, parseInt(e.target.value))}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={isGenerating}
                >
                  <option value={1}>Low</option>
                  <option value={2}>Low-Medium</option>
                  <option value={3}>Medium</option>
                  <option value={4}>Medium-High</option>
                  <option value={5}>High</option>
                </select>

                {/* Remove button */}
                {highLevelGoals.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeGoal(index)}
                    className="p-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors"
                    disabled={isGenerating}
                    title="Remove goal"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addGoal}
            className="mt-3 text-blue-600 hover:text-blue-800 text-sm font-medium transition-colors flex items-center"
            disabled={isGenerating}
          >
            <Plus className="w-4 h-4 mr-1" />
            Add Goal
          </button>
        </div>

        {/* Project Metadata */}
        <div className="border-t pt-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Project Metadata</h3>

          {/* Timeline */}
          <div className="mb-4">
            <label htmlFor="timeline" className="block text-sm font-medium text-gray-700 mb-2">
              <Calendar className="w-4 h-4 inline mr-1" />
              Timeline
            </label>
            <input
              id="timeline"
              type="text"
              value={timeline}
              onChange={(e) => setTimeline(e.target.value)}
              placeholder="e.g., 3 months, Q2 2024, 6-12 months"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              disabled={isGenerating}
            />
          </div>

          {/* Stakeholders */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Users className="w-4 h-4 inline mr-1" />
              Stakeholders
            </label>
            <div className="space-y-2">
              {stakeholders.map((stakeholder, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={stakeholder}
                    onChange={(e) => updateStakeholder(index, e.target.value)}
                    placeholder={`Stakeholder ${index + 1}...`}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    disabled={isGenerating}
                  />
                  <button
                    type="button"
                    onClick={() => removeStakeholder(index)}
                    className="p-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors"
                    disabled={isGenerating}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={addStakeholder}
                className="text-blue-600 hover:text-blue-800 text-sm font-medium transition-colors flex items-center"
                disabled={isGenerating}
              >
                <Plus className="w-4 h-4 mr-1" />
                Add Stakeholder
              </button>
            </div>
          </div>

          {/* Constraints */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <AlertTriangle className="w-4 h-4 inline mr-1" />
              Constraints
            </label>
            <div className="space-y-2">
              {constraints.map((constraint, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={constraint}
                    onChange={(e) => updateConstraint(index, e.target.value)}
                    placeholder={`Constraint ${index + 1}...`}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    disabled={isGenerating}
                  />
                  <button
                    type="button"
                    onClick={() => removeConstraint(index)}
                    className="p-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors"
                    disabled={isGenerating}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={addConstraint}
                className="text-blue-600 hover:text-blue-800 text-sm font-medium transition-colors flex items-center"
                disabled={isGenerating}
              >
                <Plus className="w-4 h-4 mr-1" />
                Add Constraint
              </button>
            </div>
          </div>

          {/* Branding */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Branding (Optional)
            </label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="primary-color" className="block text-xs text-gray-600 mb-1">
                  Primary Color
                </label>
                <input
                  id="primary-color"
                  type="color"
                  value={branding.primaryColor || '#3B82F6'}
                  onChange={(e) => updateBranding('primaryColor', e.target.value)}
                  className="w-full h-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={isGenerating}
                />
              </div>
              <div>
                <label htmlFor="secondary-color" className="block text-xs text-gray-600 mb-1">
                  Secondary Color
                </label>
                <input
                  id="secondary-color"
                  type="color"
                  value={branding.secondaryColor || '#10B981'}
                  onChange={(e) => updateBranding('secondaryColor', e.target.value)}
                  className="w-full h-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={isGenerating}
                />
              </div>
              <div>
                <label htmlFor="logo-url" className="block text-xs text-gray-600 mb-1">
                  Logo URL
                </label>
                <input
                  id="logo-url"
                  type="url"
                  value={branding.logo}
                  onChange={(e) => updateBranding('logo', e.target.value)}
                  placeholder="https://example.com/logo.png"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={isGenerating}
                />
              </div>
            </div>
          </div>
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
            <span className="text-sm text-blue-700">Generating project settings suggestions...</span>
          </div>
        </div>
      )}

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
          disabled={isGenerating || !projectName.trim() || !missionStatement.trim()}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          Next
        </button>
      </div>
    </div>
  );
};
