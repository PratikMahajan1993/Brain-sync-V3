import { CheckCircle, Circle, Info, Sparkles } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { CapturedData, ConversationState } from '../../types/qna-bootstrap';

interface ProjectInformationViewerProps {
  capturedData: CapturedData;
  completeness: number;
  conversationState: ConversationState;
  recentlyUpdatedFields?: Set<keyof CapturedData>;
  onFieldClick?: (field: keyof CapturedData) => void;
  canProceed?: boolean;
  onProceed?: () => void;
  isLoading?: boolean;
}

export const ProjectInformationViewer: React.FC<ProjectInformationViewerProps> = ({
  capturedData,
  completeness,
  conversationState,
  recentlyUpdatedFields = new Set(),
  onFieldClick,
  canProceed = false,
  onProceed,
  isLoading = false
}) => {
  const [animatingFields, setAnimatingFields] = useState<Set<keyof CapturedData>>(new Set());

  // Handle field animations when recentlyUpdatedFields changes
  useEffect(() => {
    if (recentlyUpdatedFields.size > 0) {
      setAnimatingFields(new Set(recentlyUpdatedFields));

      // Clear animation after 3 seconds
      const timer = setTimeout(() => {
        setAnimatingFields(new Set());
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [recentlyUpdatedFields]);
  const getFieldStatus = (value: string | string[], minLength: number = 3) => {
    if (Array.isArray(value)) {
      return value.length > 0 ? 'complete' : 'incomplete';
    }
    return value && value.trim().length >= minLength ? 'complete' : 'incomplete';
  };

  const fields = [
    {
      key: 'projectName',
      label: 'Project Name',
      value: capturedData.projectName,
      status: getFieldStatus(capturedData.projectName, 3)
    },
    {
      key: 'projectDescription',
      label: 'Project Description',
      value: capturedData.projectDescription,
      status: getFieldStatus(capturedData.projectDescription, 10)
    },
    {
      key: 'coreFeatures',
      label: 'Core Features',
      value: capturedData.coreFeatures,
      status: getFieldStatus(capturedData.coreFeatures, 3)
    },
    {
      key: 'targetAudience',
      label: 'Target Audience',
      value: capturedData.targetAudience,
      status: getFieldStatus(capturedData.targetAudience, 5)
    },
    {
      key: 'technicalRequirements',
      label: 'Technical Requirements',
      value: capturedData.technicalRequirements,
      status: getFieldStatus(capturedData.technicalRequirements, 1)
    },
    {
      key: 'timeline',
      label: 'Timeline',
      value: capturedData.timeline,
      status: getFieldStatus(capturedData.timeline, 3)
    },
    {
      key: 'budget',
      label: 'Budget',
      value: capturedData.budget,
      status: getFieldStatus(capturedData.budget, 3)
    },
    {
      key: 'successMetrics',
      label: 'Success Metrics',
      value: capturedData.successMetrics,
      status: getFieldStatus(capturedData.successMetrics, 1)
    }
  ];

  const getStateDescription = () => {
    switch (conversationState) {
      case 'greeting':
        return 'Welcome! Let\'s start by understanding your project idea.';
      case 'exploring_idea':
        return 'Exploring and refining your project concept.';
      case 'gathering_basics':
        return 'Gathering basic project information (name, description).';
      case 'defining_features':
        return 'Defining core features and capabilities.';
      case 'identifying_audience':
        return 'Understanding your target audience.';
      case 'technical_discussion':
        return 'Discussing technical requirements and constraints.';
      case 'suggesting_structure':
        return 'Suggesting project structure and AI specialists.';
      case 'confirming_completeness':
        return 'Reviewing gathered information for completeness.';
      case 'ready_for_blueprint':
        return 'Ready to create your detailed project blueprint!';
      default:
        return 'Project consultation in progress.';
    }
  };

  const getStateColor = () => {
    switch (conversationState) {
      case 'greeting':
      case 'exploring_idea':
        return 'text-blue-600 bg-blue-50';
      case 'gathering_basics':
      case 'defining_features':
      case 'identifying_audience':
      case 'technical_discussion':
        return 'text-yellow-600 bg-yellow-50';
      case 'suggesting_structure':
      case 'confirming_completeness':
        return 'text-orange-600 bg-orange-50';
      case 'ready_for_blueprint':
        return 'text-green-600 bg-green-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  return (
    <div className="w-full max-w-md bg-white rounded-lg shadow-lg border border-gray-200 p-6">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-semibold text-gray-900">Project Information</h3>
          <div className={`px-3 py-1 rounded-full text-sm font-medium ${getStateColor()}`}>
            {completeness}% Complete
          </div>
        </div>
        <p className="text-sm text-gray-600 flex items-center">
          <Info className="h-4 w-4 mr-2" />
          {getStateDescription()}
        </p>
      </div>

      {/* Progress Bar */}
      <div className="mb-6">
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${completeness}%` }}
          />
        </div>
      </div>

      {/* Fields List */}
      <div className="space-y-3">
        {fields.map((field) => {
          const isAnimating = animatingFields.has(field.key);
          const isRecentlyUpdated = recentlyUpdatedFields.has(field.key);

          return (
            <div
              key={field.key}
              className={`flex items-start space-x-3 transition-all duration-300 ${isAnimating ? 'animate-pulse' : ''
                } ${onFieldClick ? 'cursor-pointer hover:bg-gray-50 rounded-lg p-2 -m-2' : ''}`}
              onClick={() => onFieldClick?.(field.key)}
            >
              <div className="flex-shrink-0 mt-0.5">
                {field.status === 'complete' ? (
                  <CheckCircle className={`h-4 w-4 text-green-500 ${isRecentlyUpdated ? 'animate-bounce' : ''
                    }`} />
                ) : (
                  <Circle className="h-4 w-4 text-gray-300" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className={`text-sm font-medium ${field.status === 'complete' ? 'text-green-700' : 'text-gray-500'
                    }`}>
                    {field.label}
                    {isRecentlyUpdated && (
                      <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 animate-fade-in">
                        Just captured!
                      </span>
                    )}
                  </p>
                  {Array.isArray(field.value) && field.value.length > 0 && (
                    <span className="text-xs text-gray-500">
                      {field.value.length} item{field.value.length !== 1 ? 's' : ''}
                    </span>
                  )}
                </div>
                {field.value && (
                  <div className="mt-1">
                    {Array.isArray(field.value) ? (
                      <div className="space-y-1">
                        {field.value.slice(0, 2).map((item, index) => (
                          <p key={index} className="text-xs text-gray-600 truncate">
                            • {item}
                          </p>
                        ))}
                        {field.value.length > 2 && (
                          <p className="text-xs text-gray-500">
                            +{field.value.length - 2} more...
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-600 truncate">
                        {field.value}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Next Steps */}
      {conversationState === 'ready_for_blueprint' && canProceed && (
        <div className="mt-6 p-4 bg-green-50 rounded-lg border border-green-200">
          <div className="flex items-center">
            <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
            <p className="text-sm font-medium text-green-800">
              Ready to create your project blueprint!
            </p>
          </div>
          <p className="text-xs text-green-600 mt-1 mb-3">
            Click "Generate Blueprint" to create your detailed project plan.
          </p>
          {onProceed && (
            <button
              onClick={onProceed}
              disabled={isLoading}
              className="w-full px-4 py-3 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg hover:from-green-700 hover:to-green-800 disabled:opacity-50 flex items-center justify-center space-x-2 transition-all duration-200"
            >
              <Sparkles className="h-5 w-5" />
              <span>{isLoading ? 'Generating...' : 'Generate Project Blueprint'}</span>
            </button>
          )}
        </div>
      )}

      {conversationState === 'confirming_completeness' && !canProceed && (
        <div className="mt-6 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
          <div className="flex items-center">
            <Circle className="h-5 w-5 text-yellow-500 mr-2" />
            <p className="text-sm font-medium text-yellow-800">
              Almost there!
            </p>
          </div>
          <p className="text-xs text-yellow-600 mt-1">
            I just need a bit more information to create your project blueprint.
          </p>
        </div>
      )}

      {conversationState !== 'ready_for_blueprint' && conversationState !== 'confirming_completeness' && (
        <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <div className="flex items-center">
            <Info className="h-5 w-5 text-blue-500 mr-2" />
            <p className="text-sm font-medium text-blue-800">
              Keep sharing details about your project
            </p>
          </div>
          <p className="text-xs text-blue-600 mt-1">
            The more information you provide, the better I can help you create a comprehensive project blueprint.
          </p>
        </div>
      )}
    </div>
  );
};



