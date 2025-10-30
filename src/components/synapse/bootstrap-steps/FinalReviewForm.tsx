import React, { useEffect, useState } from 'react';
import { BootstrapSessionService } from '../../../services/BootstrapSessionService';
import type { FinalReviewData } from '../../../types/bootstrap';

interface FinalReviewFormProps {
  sessionId: string;
  sessionData: {
    project_name?: string;
    project_description?: string;
    mission_statement?: string;
    high_level_goals?: string[];
    knowledge_files_data?: Array<{
      title: string;
      category: string;
      description: string;
    }>;
    ai_agents_data?: Array<{
      name: string;
      description: string;
      capabilities: string[];
    }>;
  };
  onNext: () => void;
  onBack: () => void;
  onEditStep: (step: number) => void;
}

export const FinalReviewForm: React.FC<FinalReviewFormProps> = ({
  sessionId,
  sessionData,
  onNext,
  onBack,
  onEditStep
}) => {
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [finalReviewData, setFinalReviewData] = useState<FinalReviewData | null>(null);

  useEffect(() => {
    // Prepare final review data
    const reviewData: FinalReviewData = {
      projectSettings: {
        name: sessionData.project_name || '',
        description: sessionData.project_description || '',
        missionStatement: sessionData.mission_statement || '',
        goals: sessionData.high_level_goals || []
      },
      knowledgeFiles: (sessionData.knowledge_files_data || []).map(file => ({
        title: file.title,
        category: file.category,
        description: file.description
      })),
      aiAgents: (sessionData.ai_agents_data || []).map(agent => ({
        name: agent.name,
        description: agent.description,
        capabilities: agent.capabilities
      }))
    };
    setFinalReviewData(reviewData);
  }, [sessionData]);

  const handleCreateProject = async () => {
    setIsSaving(true);
    setError(null);

    try {
      // Final review is just a confirmation step - no data to save
      // The actual project creation happens in the parent component
      onNext();
    } catch (err) {
      console.error('Error creating project:', err);
      setError('Failed to create project. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveAsDraft = async () => {
    if (!finalReviewData) return;

    setIsSaving(true);
    setError(null);

    try {
      await BootstrapSessionService.saveStep5Data(sessionId, finalReviewData);
      // Close modal without creating project
      onNext();
    } catch (err) {
      console.error('Error saving draft:', err);
      setError('Failed to save draft. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!finalReviewData) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Final Review</h2>
        <p className="text-gray-600">
          Review all your project settings before creating the project
        </p>
      </div>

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

      {/* Project Settings */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <div className="p-4 bg-gray-50 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">Project Settings</h3>
            <button
              onClick={() => onEditStep(2)}
              className="px-3 py-1 text-sm text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded transition-colors"
            >
              Edit
            </button>
          </div>
        </div>
        <div className="p-4 space-y-3">
          <div>
            <span className="text-sm font-medium text-gray-700">Name:</span>
            <span className="ml-2 text-gray-900">{finalReviewData.projectSettings.name}</span>
          </div>
          {finalReviewData.projectSettings.description && (
            <div>
              <span className="text-sm font-medium text-gray-700">Description:</span>
              <span className="ml-2 text-gray-900">{finalReviewData.projectSettings.description}</span>
            </div>
          )}
          <div>
            <span className="text-sm font-medium text-gray-700">Mission:</span>
            <span className="ml-2 text-gray-900">{finalReviewData.projectSettings.missionStatement}</span>
          </div>
          <div>
            <span className="text-sm font-medium text-gray-700">Goals:</span>
            <ul className="ml-2 text-gray-900 list-disc list-inside">
              {finalReviewData.projectSettings.goals.map((goal, index) => (
                <li key={index}>{goal}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Knowledge Files */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <div className="p-4 bg-gray-50 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">
              Knowledge Files ({finalReviewData.knowledgeFiles.length})
            </h3>
            <button
              onClick={() => onEditStep(3)}
              className="px-3 py-1 text-sm text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded transition-colors"
            >
              Edit
            </button>
          </div>
        </div>
        <div className="p-4">
          <div className="space-y-2">
            {finalReviewData.knowledgeFiles.map((file, index) => (
              <div key={index} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-b-0">
                <div>
                  <div className="font-medium text-gray-900">{file.title}</div>
                  <div className="text-sm text-gray-600">{file.description}</div>
                </div>
                <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full">
                  {file.category}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* AI Agents */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <div className="p-4 bg-gray-50 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">
              AI Agents ({finalReviewData.aiAgents.length})
            </h3>
            <button
              onClick={() => onEditStep(4)}
              className="px-3 py-1 text-sm text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded transition-colors"
            >
              Edit
            </button>
          </div>
        </div>
        <div className="p-4">
          <div className="space-y-3">
            {finalReviewData.aiAgents.map((agent, index) => (
              <div key={index} className="py-2 border-b border-gray-100 last:border-b-0">
                <div className="font-medium text-gray-900">{agent.name}</div>
                <div className="text-sm text-gray-600 mb-2">{agent.description}</div>
                <div className="flex flex-wrap gap-1">
                  {agent.capabilities.map((capability, capIndex) => (
                    <span
                      key={capIndex}
                      className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
                    >
                      {capability.replace(/_/g, ' ')}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="text-sm font-medium text-blue-800 mb-2">Project Summary</h4>
        <div className="grid grid-cols-3 gap-4 text-sm">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">{finalReviewData.knowledgeFiles.length}</div>
            <div className="text-blue-700">Knowledge Files</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">{finalReviewData.aiAgents.length}</div>
            <div className="text-blue-700">AI Agents</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">{finalReviewData.projectSettings.goals.length}</div>
            <div className="text-blue-700">Goals</div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-between">
        <button
          onClick={onBack}
          className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          disabled={isSaving}
        >
          Back
        </button>
        <div className="flex space-x-3">
          <button
            onClick={handleSaveAsDraft}
            disabled={isSaving}
            className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 transition-colors"
          >
            Save as Draft
          </button>
          <button
            onClick={handleCreateProject}
            disabled={isSaving}
            className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center"
          >
            {isSaving ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Creating Project...
              </>
            ) : (
              <>
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Create Project
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
