import { ArrowLeft, CheckCircle, Edit3, Loader2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { QnABootstrapService } from '../../services/QnABootstrapService';
import { QnASession } from '../../types/qna-bootstrap';

export const BlueprintReviewScreen: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [session, setSession] = useState<QnASession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    if (sessionId) {
      loadSession();
    }
  }, [sessionId]);

  const loadSession = async () => {
    if (!sessionId) return;

    try {
      const sessionData = await QnABootstrapService.getSession(sessionId);
      if (sessionData) {
        setSession(sessionData);
      } else {
        setError('Session not found');
      }
    } catch (err) {
      setError('Failed to load session');
      console.error('Load session error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmBlueprint = async () => {
    if (!session || !session.project_blueprint || !user) return;

    setIsGenerating(true);
    try {
      // Create project from blueprint
      const { projectId } = await QnABootstrapService.createProjectFromBlueprint(
        sessionId!,
        user.id
      );

      // Navigate to file generation screen
      navigate(`/bootstrap/generate/${sessionId}`);
    } catch (err) {
      setError('Failed to create project');
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleEditBlueprint = () => {
    // TODO: Implement blueprint editing
    console.log('Edit blueprint');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading blueprint...</p>
        </div>
      </div>
    );
  }

  if (error || !session || !session.project_blueprint) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error || 'No blueprint found'}</p>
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

  const blueprint = session.project_blueprint;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/')}
              className="p-2 hover:bg-gray-100 rounded-lg"
              title="Back to Project Selection"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-xl font-semibold text-gray-900">Project Blueprint Review</h1>
              <p className="text-sm text-gray-600">Review and confirm your project blueprint</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={handleEditBlueprint}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 flex items-center space-x-2"
            >
              <Edit3 className="h-4 w-4" />
              <span>Edit</span>
            </button>
            <button
              onClick={handleConfirmBlueprint}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center space-x-2"
            >
              <CheckCircle className="h-4 w-4" />
              <span>Create Project</span>
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          {/* Project Overview */}
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900 mb-2">{blueprint.projectName}</h2>
            <p className="text-gray-600">{blueprint.projectMission}</p>
          </div>

          {/* Knowledge Files */}
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-md font-semibold text-gray-900 mb-3">Knowledge Files ({blueprint.knowledgeFiles.length})</h3>
            <div className="space-y-3">
              {blueprint.knowledgeFiles.map((file, index) => (
                <div key={file.id} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
                  <div className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900">{file.title}</h4>
                    <p className="text-sm text-gray-600">{file.description}</p>
                    <div className="mt-1">
                      <span className="inline-block px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded">
                        {file.category}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* AI Specialists */}
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-md font-semibold text-gray-900 mb-3">AI Specialists ({blueprint.aiSpecialists.length})</h3>
            <div className="grid md:grid-cols-2 gap-4">
              {blueprint.aiSpecialists.map((specialist, index) => (
                <div key={index} className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium text-gray-900">{specialist.name}</h4>
                  <p className="text-sm text-gray-600 mt-1">{specialist.description}</p>
                  <div className="mt-2 flex items-center space-x-2">
                    <span className="text-xs text-gray-500">{specialist.role}</span>
                    <span className="text-xs text-gray-400">•</span>
                    <span className="text-xs text-gray-500">{specialist.model}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Usage Guidelines */}
          {blueprint.usageGuidelines && (
            <div className="px-6 py-4">
              <h3 className="text-md font-semibold text-gray-900 mb-3">Usage Guidelines</h3>
              <div className="prose prose-sm max-w-none">
                <pre className="whitespace-pre-wrap text-gray-700 bg-gray-50 p-4 rounded-lg">
                  {blueprint.usageGuidelines}
                </pre>
              </div>
            </div>
          )}

          {/* Raw JSON (for debugging) */}
          <details className="px-6 py-4 border-t border-gray-200">
            <summary className="cursor-pointer text-sm font-medium text-gray-700 hover:text-gray-900">
              View Raw JSON
            </summary>
            <pre className="mt-3 text-xs bg-gray-100 p-4 rounded-lg overflow-auto">
              {JSON.stringify(blueprint, null, 2)}
            </pre>
          </details>
        </div>
      </div>
    </div>
  );
};
