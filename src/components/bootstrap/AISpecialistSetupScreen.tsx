import { ArrowLeft, CheckCircle, Loader2, Sparkles } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { AISpecialistGenerationService } from '../../services/AISpecialistGenerationService';
import { QnABootstrapService } from '../../services/QnABootstrapService';
import type { AIAgentConfig, QnASession } from '../../types/qna-bootstrap';

interface SpecialistData {
  config: AIAgentConfig;
  systemPrompt: string;
  usageGuidelines: string;
  isGeneratingPrompt: boolean;
  isGeneratingGuidelines: boolean;
  isComplete: boolean;
}

export const AISpecialistSetupScreen: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [session, setSession] = useState<QnASession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [specialists, setSpecialists] = useState<SpecialistData[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [currentGeneratingIndex, setCurrentGeneratingIndex] = useState(0);

  useEffect(() => {
    if (sessionId) {
      loadSession();
    }
  }, [sessionId]);

  const loadSession = async () => {
    if (!sessionId) return;

    try {
      const sessionData = await QnABootstrapService.getSession(sessionId);
      if (sessionData && sessionData.project_blueprint) {
        setSession(sessionData);

        // Initialize specialist data
        const initialSpecialists: SpecialistData[] =
          sessionData.project_blueprint.aiSpecialists.map(config => ({
            config,
            systemPrompt: '',
            usageGuidelines: '',
            isGeneratingPrompt: false,
            isGeneratingGuidelines: false,
            isComplete: false
          }));

        setSpecialists(initialSpecialists);

        // Start generating first specialist
        if (initialSpecialists.length > 0) {
          generateSpecialistContent(sessionData, 0);
        }
      } else {
        setError('Session or blueprint not found');
      }
    } catch (err) {
      setError('Failed to load session');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const generateSpecialistContent = async (
    sessionData: QnASession,
    index: number
  ) => {
    if (!sessionData.project_blueprint) return;
    if (index >= sessionData.project_blueprint.aiSpecialists.length) return;

    const specialist = sessionData.project_blueprint.aiSpecialists[index];
    setCurrentGeneratingIndex(index);

    // Generate system prompt
    setSpecialists(prev => prev.map((s, i) =>
      i === index ? { ...s, isGeneratingPrompt: true } : s
    ));

    try {
      await AISpecialistGenerationService.generateSystemPrompt(
        specialist,
        {
          projectName: sessionData.project_blueprint.projectName,
          projectMission: sessionData.project_blueprint.projectMission
        },
        sessionData.project_blueprint.knowledgeFiles.map(f => f.title),
        (chunk) => {
          setSpecialists(prev => prev.map((s, i) =>
            i === index ? { ...s, systemPrompt: s.systemPrompt + chunk } : s
          ));
        },
        async (fullPrompt) => {
          setSpecialists(prev => prev.map((s, i) =>
            i === index ? { ...s, isGeneratingPrompt: false } : s
          ));

          // Generate usage guidelines
          setSpecialists(prev => prev.map((s, i) =>
            i === index ? { ...s, isGeneratingGuidelines: true } : s
          ));

          await AISpecialistGenerationService.generateUsageGuidelines(
            specialist,
            {
              projectName: sessionData.project_blueprint!.projectName,
              projectMission: sessionData.project_blueprint!.projectMission
            },
            sessionData.project_blueprint!.knowledgeFiles.map(f => f.title),
            (chunk) => {
              setSpecialists(prev => prev.map((s, i) =>
                i === index ? { ...s, usageGuidelines: s.usageGuidelines + chunk } : s
              ));
            },
            (fullGuidelines) => {
              setSpecialists(prev => prev.map((s, i) =>
                i === index ? {
                  ...s,
                  isGeneratingGuidelines: false,
                  isComplete: true
                } : s
              ));

              // Generate next specialist
              if (index + 1 < sessionData.project_blueprint!.aiSpecialists.length) {
                setTimeout(() => {
                  generateSpecialistContent(sessionData, index + 1);
                }, 500);
              }
            },
            (err) => {
              setError(`Failed to generate guidelines: ${err.message}`);
              setSpecialists(prev => prev.map((s, i) =>
                i === index ? { ...s, isGeneratingGuidelines: false } : s
              ));
            }
          );
        },
        (err) => {
          setError(`Failed to generate system prompt: ${err.message}`);
          setSpecialists(prev => prev.map((s, i) =>
            i === index ? { ...s, isGeneratingPrompt: false } : s
          ));
        }
      );
    } catch (err) {
      setError('Failed to start generation');
    }
  };

  const handleSaveSpecialists = async () => {
    if (!session?.project_id || !user) return;

    setIsSaving(true);
    try {
      for (const specialist of specialists) {
        await AISpecialistGenerationService.saveSpecialist(
          session.project_id,
          user.id,
          specialist.config,
          specialist.systemPrompt,
          specialist.usageGuidelines
        );
      }

      // Update session status
      await QnABootstrapService.updateSession(sessionId!, {
        status: 'completed'
      });

      // Navigate to main app/project
      navigate('/');
    } catch (err) {
      setError(`Failed to save specialists: ${err}`);
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (error && !specialists.length) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={() => navigate('/')}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const allComplete = specialists.every(s => s.isComplete);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate(`/bootstrap/chunks/${sessionId}`)}
              className="p-2 hover:bg-gray-100 rounded-lg"
              title="Back to Chunks"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                AI Specialist Setup
              </h1>
              <p className="text-sm text-gray-600 mt-1">
                Generating system prompts and usage guidelines
              </p>
            </div>
          </div>
          {allComplete && (
            <button
              onClick={handleSaveSpecialists}
              disabled={isSaving}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center space-x-2"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-5 w-5" />
                  <span>Create Specialists & Complete</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        {specialists.map((specialist, index) => (
          <div
            key={specialist.config.name}
            className="bg-white rounded-lg shadow-sm p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">
                  {specialist.config.name}
                </h2>
                <p className="text-sm text-gray-600 mt-1">
                  {specialist.config.description}
                </p>
              </div>
              {specialist.isComplete ? (
                <CheckCircle className="h-6 w-6 text-green-600" />
              ) : index === currentGeneratingIndex ? (
                <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
              ) : (
                <div className="h-6 w-6 rounded-full border-2 border-gray-300" />
              )}
            </div>

            <div className="space-y-4">
              {/* System Prompt */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  System Prompt
                  {specialist.isGeneratingPrompt && (
                    <span className="ml-2 text-blue-600">(Generating...)</span>
                  )}
                </label>
                <textarea
                  value={specialist.systemPrompt}
                  onChange={(e) => {
                    setSpecialists(prev => prev.map((s, i) =>
                      i === index ? { ...s, systemPrompt: e.target.value } : s
                    ));
                  }}
                  rows={6}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="System prompt will be generated here..."
                />
              </div>

              {/* Usage Guidelines */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Usage Guidelines
                  {specialist.isGeneratingGuidelines && (
                    <span className="ml-2 text-blue-600">(Generating...)</span>
                  )}
                </label>
                <textarea
                  value={specialist.usageGuidelines}
                  onChange={(e) => {
                    setSpecialists(prev => prev.map((s, i) =>
                      i === index ? { ...s, usageGuidelines: e.target.value } : s
                    ));
                  }}
                  rows={8}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Usage guidelines will be generated here..."
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};




