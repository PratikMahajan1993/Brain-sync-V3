import { CheckCircle, Loader2, Send, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { SynapseKnowledgeChatService } from '../../../services/SynapseKnowledgeChatService';
import type { BootstrapKnowledgeFile } from '../../../types/bootstrap';
import type {
  SynapseChatMessage,
  UploadedRawFile
} from '../../../types/synapse-knowledge-chat';
import { ChatMessage } from './ChatMessage';
import { FileUploadZone } from './FileUploadZone';

interface Props {
  sessionId: string;
  projectData: {
    name?: string;
    missionStatement?: string;
    goals?: string[];
  };
  conversationHistory: SynapseChatMessage[];
  uploadedFiles: UploadedRawFile[];
  extractedTemplates: BootstrapKnowledgeFile[];
  onMessageSent: (message: SynapseChatMessage) => void;
  onFileUploaded: (file: UploadedRawFile, template: BootstrapKnowledgeFile) => void;
  onProceedToRefinement: () => void;
}

export const ConversationScreen: React.FC<Props> = ({
  sessionId,
  projectData,
  conversationHistory,
  uploadedFiles,
  extractedTemplates,
  onMessageSent,
  onFileUploaded,
  onProceedToRefinement
}) => {
  const [inputMessage, setInputMessage] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const MAX_FILES = 10;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversationHistory]);

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isProcessing) return;

    const userMessage: SynapseChatMessage = {
      role: 'user',
      content: inputMessage.trim(),
      timestamp: new Date().toISOString()
    };

    onMessageSent(userMessage);
    setInputMessage('');
    setIsProcessing(true);

    try {
      const assistantMessage = await SynapseKnowledgeChatService.sendMessage(
        sessionId,
        userMessage.content,
        conversationHistory
      );

      // Check if Gemini returned a function call
      if (assistantMessage.functionCall) {
        const fnName = assistantMessage.functionCall.name;

        // Handle function calls locally
        if (fnName === 'confirm_new_project') {
          const args = assistantMessage.functionCall.args;
          // Execute function logic (e.g., if isNewProject, skip to template generation)
          if (args?.isNewProject && !args?.hasExistingKnowledge) {
            // User wants new project - we'll proceed directly to generating templates
            // In future, could trigger template generation here
          }
        } else if (fnName === 'finalize_template_list') {
          // User is ready to proceed - this is handled by the "Done" button
        }

        // Send function response back to Gemini
        const functionResponse: SynapseChatMessage = {
          role: 'user',
          content: `Function ${fnName} executed with result: ${JSON.stringify(assistantMessage.functionCall.args)}`,
          timestamp: new Date().toISOString(),
          functionResponse: assistantMessage.functionCall.args
        };

        // Get final response from Gemini after function execution
        const finalMessage = await SynapseKnowledgeChatService.sendMessage(
          sessionId,
          `Function executed: ${fnName}`,
          [...conversationHistory, userMessage, assistantMessage, functionResponse]
        );

        onMessageSent(finalMessage);
      } else {
        // Normal text response
        onMessageSent(assistantMessage);
      }
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage: SynapseChatMessage = {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date().toISOString()
      };
      onMessageSent(errorMessage);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    if (uploadedFiles.length >= MAX_FILES) {
      alert(`Maximum ${MAX_FILES} files allowed.`);
      return;
    }

    setIsUploading(true);
    try {
      const content = await file.text();
      const { template, rawFileId } = await SynapseKnowledgeChatService.processFileUpload(
        sessionId,
        file.name,
        content,
        conversationHistory
      );

      const uploadedFile: UploadedRawFile = {
        id: rawFileId,
        filename: file.name,
        rawContent: content,
        uploadedAt: new Date().toISOString(),
        extractedTemplate: template,
        processingStatus: 'completed'
      };

      onFileUploaded(uploadedFile, template);

      // Send a message to chat about the file
      const fileMessage: SynapseChatMessage = {
        role: 'assistant',
        content: `I've processed "${file.name}" and extracted a knowledge file template: **${template.title}** (${template.category}). The template card has been added below.`,
        timestamp: new Date().toISOString()
      };
      onMessageSent(fileMessage);
    } catch (error) {
      console.error('Error uploading file:', error);
      alert(`Failed to process file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsUploading(false);
    }
  };

  const removeTemplate = (index: number) => {
    // This would need to be handled by the parent component
    // For now, just log
    console.log('Remove template at index:', index);
  };

  const canProceed = extractedTemplates.length > 0;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200">
        <h2 className="text-xl font-semibold text-gray-900">Synapse Knowledge Chat</h2>
        <p className="text-sm text-gray-600 mt-1">
          Tell me about your existing project knowledge or upload files. I'll help extract knowledge file templates.
        </p>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left: Chat Interface */}
        <div className="flex-1 flex flex-col border-r border-gray-200">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-6">
            {conversationHistory.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <p>Start a conversation to tell me about your existing knowledge, or upload files below.</p>
              </div>
            )}
            {conversationHistory.map((message, index) => (
              <ChatMessage key={index} message={message} />
            ))}
            {isProcessing && (
              <div className="flex justify-start mb-4">
                <div className="bg-gray-100 rounded-lg px-4 py-3">
                  <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* File Upload Zone */}
          <div className="px-6 pb-4 border-t border-gray-200">
            <FileUploadZone
              onFileUpload={handleFileUpload}
              maxFiles={MAX_FILES}
              currentFileCount={uploadedFiles.length}
            />
            {isUploading && (
              <div className="mt-2 flex items-center text-sm text-gray-600">
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                Processing file...
              </div>
            )}
          </div>

          {/* Input */}
          <div className="px-6 pb-4 border-t border-gray-200">
            <div className="flex items-center space-x-2">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                placeholder="Type your message..."
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                disabled={isProcessing}
              />
              <button
                onClick={handleSendMessage}
                disabled={isProcessing || !inputMessage.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Right: Template Cards */}
        <div className="w-96 flex flex-col border-l border-gray-200 bg-gray-50">
          <div className="px-4 py-3 border-b border-gray-200 bg-white">
            <h3 className="text-sm font-semibold text-gray-900">Extracted Templates</h3>
            <p className="text-xs text-gray-500 mt-1">
              {extractedTemplates.length} template{extractedTemplates.length !== 1 ? 's' : ''}
            </p>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {extractedTemplates.length === 0 ? (
              <div className="text-center py-8 text-gray-400 text-sm">
                <p>No templates extracted yet.</p>
                <p className="mt-2">Upload files or chat to get started.</p>
              </div>
            ) : (
              extractedTemplates.map((template, index) => (
                <div
                  key={index}
                  className="bg-white border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between">
                      <h5 className="font-medium text-gray-900">{template.title}</h5>
                      <button
                        onClick={() => removeTemplate(index)}
                        className="text-gray-400 hover:text-red-600 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-sm text-gray-600 line-clamp-2">{template.description}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                        {template.category}
                      </span>
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Done Button */}
          <div className="px-4 py-3 border-t border-gray-200 bg-white">
            <button
              onClick={onProceedToRefinement}
              disabled={!canProceed}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              Done ({extractedTemplates.length})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};


