import { ArrowLeft, CheckCircle, Loader2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { FileContentGenerationService } from '../../services/FileContentGenerationService';
import { QnABootstrapService } from '../../services/QnABootstrapService';
import type { KnowledgeFileTemplate, QnASession } from '../../types/qna-bootstrap';

export const FileGenerationScreen: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [session, setSession] = useState<QnASession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [currentFileIndex, setCurrentFileIndex] = useState(0);
  const [generatedFileIds, setGeneratedFileIds] = useState<string[]>([]);
  const [streamingContent, setStreamingContent] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentFile, setCurrentFile] = useState<KnowledgeFileTemplate | null>(null);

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
        // Start generating first file
        if (sessionData.project_blueprint.knowledgeFiles.length > 0) {
          generateNextFile(sessionData, 0);
        }
      } else {
        setError('Session or blueprint not found');
      }
    } catch (err) {
      setError('Failed to load session');
      console.error('Load session error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const generateNextFile = async (sessionData: QnASession, fileIndex: number) => {
    if (!sessionData.project_blueprint || !sessionData.project_id) return;

    const files = sessionData.project_blueprint.knowledgeFiles.filter(
      f => f.status !== 'skipped'
    );

    if (fileIndex >= files.length) {
      // All files generated, move to chunk review
      navigate(`/bootstrap/chunks/${sessionId}`);
      return;
    }

    const file = files[fileIndex];
    setCurrentFile(file);
    setCurrentFileIndex(fileIndex);
    setStreamingContent('');
    setIsGenerating(true);

    try {
      await FileContentGenerationService.generateFileContent(
        file,
        {
          projectName: sessionData.project_blueprint.projectName,
          projectMission: sessionData.project_blueprint.projectMission,
        },
        (chunk) => {
          setStreamingContent(prev => prev + chunk);
        },
        async (fullContent) => {
          // Save to database
          try {
            const fileId = await QnABootstrapService.createKnowledgeFile(
              sessionData.project_id!,
              file.title,
              fullContent,
              file.category,
              file.description
            );

            setGeneratedFileIds(prev => [...prev, fileId]);
            setIsGenerating(false);

            // Wait a moment then generate next file
            setTimeout(() => {
              generateNextFile(sessionData, fileIndex + 1);
            }, 1000);
          } catch (err) {
            setError(`Failed to save file: ${err}`);
            setIsGenerating(false);
          }
        },
        (err) => {
          setError(`Failed to generate content: ${err.message}`);
          setIsGenerating(false);
        }
      );
    } catch (err) {
      setError('Failed to start generation');
      setIsGenerating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading session...</p>
        </div>
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error || 'Session not found'}</p>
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

  const totalFiles = session.project_blueprint?.knowledgeFiles.filter(
    f => f.status !== 'skipped'
  ).length || 0;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate(`/bootstrap/review/${sessionId}`)}
              className="p-2 hover:bg-gray-100 rounded-lg"
              title="Back to Blueprint"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Generating Knowledge Files
              </h1>
              <p className="text-sm text-gray-600 mt-1">
                File {currentFileIndex + 1} of {totalFiles}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto p-6">
        {currentFile && (
          <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">
                  {currentFile.title}
                </h2>
                <p className="text-sm text-gray-600 mt-1">
                  {currentFile.description}
                </p>
              </div>
              {isGenerating ? (
                <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
              ) : (
                <CheckCircle className="h-6 w-6 text-green-600" />
              )}
            </div>

            <div className="border-t border-gray-200 pt-4">
              <div className="prose max-w-none">
                <pre className="whitespace-pre-wrap bg-gray-50 p-4 rounded text-sm">
                  {streamingContent || 'Generating content...'}
                </pre>
              </div>
            </div>
          </div>
        )}

        {/* Progress */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Progress</h3>
          <div className="space-y-2">
            {session.project_blueprint?.knowledgeFiles
              .filter(f => f.status !== 'skipped')
              .map((file, index) => (
                <div
                  key={file.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded"
                >
                  <span className="text-sm text-gray-700">{file.title}</span>
                  {index < currentFileIndex ? (
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  ) : index === currentFileIndex ? (
                    <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                  ) : (
                    <div className="h-5 w-5 rounded-full border-2 border-gray-300" />
                  )}
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
};




