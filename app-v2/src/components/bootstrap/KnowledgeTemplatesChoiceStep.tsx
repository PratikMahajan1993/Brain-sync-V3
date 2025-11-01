import { Brain, FileText, Sparkles } from 'lucide-react';
import React from 'react';
import { Card, CardContent } from '../ui/Card';

interface KnowledgeTemplatesChoiceStepProps {
  existingFilesCount?: number;
  onChooseQuickSetup: () => void;
  onChooseSynapseChat: () => void;
}

export const KnowledgeTemplatesChoiceStep: React.FC<KnowledgeTemplatesChoiceStepProps> = ({
  existingFilesCount = 0,
  onChooseQuickSetup,
  onChooseSynapseChat,
}) => {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-xl font-semibold text-text mb-2">Knowledge File Templates</h3>
        <p className="text-textMuted">
          Choose how you'd like to create your knowledge files
        </p>
      </div>

      {existingFilesCount > 0 && (
        <div className="p-4 bg-brand-500/10 border border-brand-500/20 rounded-lg">
          <p className="text-sm text-text">
            <strong>Note:</strong> You have {existingFilesCount} knowledge file{existingFilesCount !== 1 ? 's' : ''} already created from Synapse Chat.
            You can add more templates using Quick Setup below.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Quick Setup Option */}
        <Card
          className="cursor-pointer hover:border-brand-500/50 transition-colors"
          onClick={onChooseQuickSetup}
        >
          <CardContent className="p-6">
            <div className="flex items-center mb-4">
              <div className="w-12 h-12 bg-brand-500/20 rounded-lg flex items-center justify-center mr-4">
                <FileText className="w-6 h-6 text-brand-500" />
              </div>
              <h3 className="text-xl font-semibold text-text">Quick Setup</h3>
            </div>
            <p className="text-textMuted mb-4">
              Get started quickly with AI-suggested templates or choose from our template library.
              Perfect if you already know what knowledge files you need.
            </p>
            <ul className="space-y-2 text-sm text-textMuted mb-4">
              <li className="flex items-start">
                <Sparkles className="w-4 h-4 text-brand-500 mr-2 mt-0.5 flex-shrink-0" />
                <span>AI-suggested templates based on your project</span>
              </li>
              <li className="flex items-start">
                <Sparkles className="w-4 h-4 text-brand-500 mr-2 mt-0.5 flex-shrink-0" />
                <span>Browse template library by industry & category</span>
              </li>
              <li className="flex items-start">
                <Sparkles className="w-4 h-4 text-brand-500 mr-2 mt-0.5 flex-shrink-0" />
                <span>Create custom templates from scratch</span>
              </li>
            </ul>
            <div className="w-full px-4 py-2 bg-brand-500 text-white rounded-lg hover:bg-brand-600 transition-colors font-medium text-center">
              Choose Quick Setup
            </div>
          </CardContent>
        </Card>

        {/* Synapse Chat Option */}
        <Card
          className="cursor-pointer hover:border-purple-500/50 transition-colors"
          onClick={onChooseSynapseChat}
        >
          <CardContent className="p-6">
            <div className="flex items-center mb-4">
              <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center mr-4">
                <Brain className="w-6 h-6 text-purple-500" />
              </div>
              <h3 className="text-xl font-semibold text-text">Synapse Chat</h3>
            </div>
            <p className="text-textMuted mb-4">
              Have a conversation with Synapse AI. Upload your existing files or describe your project knowledge,
              and we'll extract and refine knowledge file templates from your content.
            </p>
            <ul className="space-y-2 text-sm text-textMuted mb-4">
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
            <div className="w-full px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors font-medium text-center">
              Choose Synapse Chat
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

