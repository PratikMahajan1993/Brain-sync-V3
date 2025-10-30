import { Brain, FileText, Sparkles } from 'lucide-react';
import React from 'react';

interface Props {
  projectData: {
    name: string;
    missionStatement: string;
    goals: string[];
  };
  onChooseQuickSetup: () => void;
  onChooseSynapseChat: () => void;
  existingFilesCount?: number;
}

export const KnowledgeFileTemplatesChoiceScreen: React.FC<Props> = ({
  projectData,
  onChooseQuickSetup,
  onChooseSynapseChat,
  existingFilesCount = 0
}) => {
  return (
    <div className="h-full flex flex-col items-center justify-center p-8">
      <div className="max-w-4xl w-full">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-3">Knowledge File Templates</h2>
          <p className="text-lg text-gray-600">
            Choose how you'd like to create your knowledge files
          </p>
        </div>

        {existingFilesCount > 0 && (
          <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-800">
              <strong>Note:</strong> You have {existingFilesCount} knowledge file{existingFilesCount !== 1 ? 's' : ''} already created from Synapse Chat.
              You can add more templates using Quick Setup below.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Quick Setup Option */}
          <div className="border-2 border-gray-200 rounded-lg p-6 hover:border-blue-400 transition-all cursor-pointer"
            onClick={onChooseQuickSetup}>
            <div className="flex items-center mb-4">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mr-4">
                <FileText className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900">Quick Setup</h3>
            </div>
            <p className="text-gray-600 mb-4">
              Get started quickly with AI-suggested templates or choose from our template library.
              Perfect if you already know what knowledge files you need.
            </p>
            <ul className="space-y-2 text-sm text-gray-600 mb-4">
              <li className="flex items-start">
                <Sparkles className="w-4 h-4 text-blue-500 mr-2 mt-0.5 flex-shrink-0" />
                <span>AI-suggested templates based on your project</span>
              </li>
              <li className="flex items-start">
                <Sparkles className="w-4 h-4 text-blue-500 mr-2 mt-0.5 flex-shrink-0" />
                <span>Browse template library by industry & category</span>
              </li>
              <li className="flex items-start">
                <Sparkles className="w-4 h-4 text-blue-500 mr-2 mt-0.5 flex-shrink-0" />
                <span>Create custom templates from scratch</span>
              </li>
            </ul>
            <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium">
              Choose Quick Setup
            </button>
          </div>

          {/* Synapse Chat Option */}
          <div className="border-2 border-gray-200 rounded-lg p-6 hover:border-blue-400 transition-all cursor-pointer"
            onClick={onChooseSynapseChat}>
            <div className="flex items-center mb-4">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mr-4">
                <Brain className="w-6 h-6 text-purple-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900">Synapse Chat</h3>
            </div>
            <p className="text-gray-600 mb-4">
              Have a conversation with Synapse AI. Upload your existing files or describe your project knowledge,
              and we'll extract and refine knowledge file templates from your content.
            </p>
            <ul className="space-y-2 text-sm text-gray-600 mb-4">
              <li className="flex items-start">
                <Brain className="w-4 h-4 text-purple-500 mr-2 mt-0.5 flex-shrink-0" />
                <span>Upload .txt or .md files for automatic extraction</span>
              </li>
              <li className="flex items-start">
                <Brain className="w-4 h-4 text-purple-500 mr-2 mt-0.5 flex-shrink-0" />
                <span>AI-powered content refinement</span>
              </li>
              <li className="flex items-start">
                <Brain className="w-4 h-4 text-purple-500 mr-2 mt-0.5 flex-shrink-0" />
                <span>Review and edit before acceptance</span>
              </li>
            </ul>
            <button className="w-full px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium">
              Choose Synapse Chat
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

