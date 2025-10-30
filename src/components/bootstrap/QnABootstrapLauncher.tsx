import { ArrowRight, Loader2, Sparkles } from 'lucide-react';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { QnABootstrapService } from '../../services/QnABootstrapService';

export const QnABootstrapLauncher: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleStartBootstrap = async () => {
    if (!user) {
      setError('You must be logged in to start a project bootstrap');
      return;
    }

    setIsCreating(true);
    setError(null);

    try {
      // Create a new Q&A bootstrap session
      const session = await QnABootstrapService.createSession(
        user.id,
        'Starting new project consultation'
      );

      // Navigate to the conversation page
      navigate(`/bootstrap/qna/${session.id}`);
    } catch (err) {
      console.error('Failed to create bootstrap session:', err);
      setError('Failed to start project bootstrap. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full">
        <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
          <div className="mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full mb-4">
              <Sparkles className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              AI-Powered Project Bootstrap
            </h1>
            <p className="text-lg text-gray-600 mb-8">
              Start a conversation with our AI to build your project step by step.
              Get personalized advice, feasibility analysis, and a complete project blueprint.
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
              <p className="text-red-700">{error}</p>
            </div>
          )}

          <div className="space-y-4">
            <button
              onClick={handleStartBootstrap}
              disabled={isCreating}
              className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-4 px-8 rounded-lg font-semibold text-lg hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2 transition-all duration-200"
            >
              {isCreating ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Starting Conversation...</span>
                </>
              ) : (
                <>
                  <span>Start Project Consultation</span>
                  <ArrowRight className="h-5 w-5" />
                </>
              )}
            </button>

            <div className="text-sm text-gray-500">
              <p>✨ Get personalized project advice</p>
              <p>📋 Generate comprehensive project blueprints</p>
              <p>🤖 Create custom AI specialists for your project</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
