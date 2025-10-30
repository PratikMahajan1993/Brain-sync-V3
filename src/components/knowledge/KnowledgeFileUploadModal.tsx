import { AlertCircle, Brain, CheckCircle, File, FileText, Image, Lightbulb, Loader2, Merge, Upload, X, Zap } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AIProcessingService, type ProcessedFileResult, type ProcessingProgress } from '../../services/AIProcessingService';
import type { KnowledgeFile } from '../../services/KnowledgeProcessingService';
import { supabase } from '../../services/supabase';

interface KnowledgeFileUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFileUploaded: (file: KnowledgeFile) => void;
  projectId: string;
}

interface FileUploadStatus {
  file: File;
  status: 'uploading' | 'ai_processing' | 'analyzing' | 'storing' | 'completed' | 'error';
  progress: number;
  message: string;
  knowledgeFile?: KnowledgeFile;
  error?: string;
  jobId?: string;
  analysisResult?: any;
  mergeSuggestions?: any[];
  synapseInsights?: any[];
  aiResult?: ProcessedFileResult;
  processingStage?: ProcessingProgress['stage'];
}

export const KnowledgeFileUploadModal: React.FC<KnowledgeFileUploadModalProps> = ({
  isOpen,
  onClose,
  onFileUploaded,
  projectId
}) => {
  const [files, setFiles] = useState<FileUploadStatus[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const aiProcessingService = useRef<AIProcessingService | null>(null);

  // Initialize AI processing service
  useEffect(() => {
    try {
      aiProcessingService.current = new AIProcessingService();
    } catch (error) {
      console.error('Failed to initialize AI processing service:', error);
    }
  }, []);

  const supportedTypes = {
    'text/plain': { icon: FileText, label: 'Text File', color: 'text-blue-600' },
    'text/markdown': { icon: FileText, label: 'Markdown', color: 'text-green-600' },
    'application/pdf': { icon: File, label: 'PDF', color: 'text-red-600' },
    'image/jpeg': { icon: Image, label: 'JPEG', color: 'text-purple-600' },
    'image/png': { icon: Image, label: 'PNG', color: 'text-purple-600' },
    'image/webp': { icon: Image, label: 'WebP', color: 'text-purple-600' }
  };

  const getFileTypeInfo = (file: File) => {
    return supportedTypes[file.type as keyof typeof supportedTypes] || {
      icon: File,
      label: 'Unknown',
      color: 'text-gray-600'
    };
  };

  const handleFileSelect = useCallback((selectedFiles: FileList | null) => {
    if (!selectedFiles) return;

    const newFiles: FileUploadStatus[] = Array.from(selectedFiles).map(file => ({
      file,
      status: 'uploading',
      progress: 0,
      message: 'Preparing upload...'
    }));

    setFiles(prev => [...prev, ...newFiles]);

    // Process each file
    newFiles.forEach((fileStatus, index) => {
      processFile(fileStatus, index);
    });
  }, []);

  const processFile = async (fileStatus: FileUploadStatus, index: number) => {
    try {
      console.log('🚀 Starting AI file processing:', {
        fileName: fileStatus.file.name,
        fileSize: fileStatus.file.size,
        fileType: fileStatus.file.type,
        projectId
      });

      if (!aiProcessingService.current) {
        throw new Error('AI processing service not initialized');
      }

      // Step 1: AI Processing
      setFiles(prev => prev.map((f, i) =>
        i === index ? { ...f, status: 'ai_processing', message: 'Starting AI processing...', progress: 10 } : f
      ));

      const aiResult = await aiProcessingService.current.processFile(
        fileStatus.file,
        (progress: ProcessingProgress) => {
          setFiles(prev => prev.map((f, i) =>
            i === index ? {
              ...f,
              status: 'ai_processing',
              message: progress.message,
              progress: progress.progress,
              processingStage: progress.stage
            } : f
          ));
        }
      );

      if (!aiResult.success) {
        throw new Error(aiResult.error || 'AI processing failed');
      }

      console.log('✅ AI processing completed:', aiResult);

      // Step 2: Store processed content
      setFiles(prev => prev.map((f, i) =>
        i === index ? {
          ...f,
          status: 'storing',
          message: 'Storing processed content...',
          progress: 80,
          aiResult: aiResult
        } : f
      ));

      // Generate file hash for the processed content
      const fileHash = await generateFileHash(fileStatus.file);

      // Call simplified Edge Function with processed content
      const { data: processResult, error: processError } = await supabase.functions.invoke('process-file', {
        body: {
          projectId,
          fileName: aiResult.title || fileStatus.file.name,
          fileType: 'text/markdown', // Always markdown after AI processing
          fileContent: aiResult.content || '',
          fileSize: aiResult.content?.length || 0,
          fileHash: fileHash,
          summary: aiResult.summary || '',
          tags: aiResult.tags || [],
          originalFileName: fileStatus.file.name,
          originalFileType: fileStatus.file.type,
          originalFileSize: fileStatus.file.size
        }
      });

      if (processError) {
        console.error('❌ Edge Function error:', processError);
        throw new Error(`Storage failed: ${processError.message}`);
      }

      if (!processResult || !processResult.success) {
        console.error('❌ Edge Function returned failure:', processResult);
        throw new Error(`Storage failed: ${processResult?.error || 'Unknown error'}`);
      }

      console.log('✅ File stored successfully:', processResult);

      // Step 3: Complete
      setFiles(prev => prev.map((f, i) =>
        i === index ? {
          ...f,
          status: 'completed',
          message: 'File processed and stored successfully!',
          progress: 100,
          knowledgeFile: processResult.knowledgeFile
        } : f
      ));

      // Call the callback
      if (processResult.knowledgeFile) {
        console.log('📞 Calling onFileUploaded callback');
        onFileUploaded(processResult.knowledgeFile);
      }

    } catch (error) {
      console.error('❌ File processing error:', error);
      setFiles(prev => prev.map((f, i) =>
        i === index ? {
          ...f,
          status: 'error',
          message: 'Failed to process file',
          error: error instanceof Error ? error.message : 'Unknown error',
          progress: 0
        } : f
      ));
    }
  };

  const readFileContent = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result;
        if (typeof content === 'string') {
          resolve(content);
        } else if (content instanceof ArrayBuffer) {
          // For binary files, convert to base64
          const base64 = btoa(String.fromCharCode(...new Uint8Array(content)));
          resolve(base64);
        } else {
          reject(new Error('Failed to read file content'));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  };

  const generateFileHash = async (file: File): Promise<string> => {
    try {
      const buffer = await file.arrayBuffer();
      const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      return hashHex;
    } catch (error) {
      console.error('Error generating file hash:', error);
      // Fallback to a simple hash based on file name and size
      return `${file.name}_${file.size}_${Date.now()}`;
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFileSelect(e.dataTransfer.files);
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const clearAllFiles = () => {
    setFiles([]);
  };

  const handleClose = () => {
    setFiles([]);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Upload Knowledge Files</h2>
            <p className="text-gray-600 mt-1">
              Upload documents, images, or text files to build your project knowledge base
            </p>
          </div>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Upload Area */}
        <div
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${isDragOver
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 hover:border-gray-400'
            }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <Upload size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Drop files here or click to browse
          </h3>
          <p className="text-gray-600 mb-4">
            Support for TXT, MD, PDF, and image files (JPEG, PNG, WebP)
          </p>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Choose Files
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".txt,.md,.pdf,.jpg,.jpeg,.png,.webp"
            onChange={(e) => handleFileSelect(e.target.files)}
            className="hidden"
          />
        </div>

        {/* File List */}
        {files.length > 0 && (
          <div className="mt-6 flex-1 overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                Uploaded Files ({files.length})
              </h3>
              <button
                onClick={clearAllFiles}
                className="text-sm text-red-600 hover:text-red-700"
              >
                Clear All
              </button>
            </div>

            <div className="space-y-3">
              {files.map((fileStatus, index) => {
                const typeInfo = getFileTypeInfo(fileStatus.file);
                const IconComponent = typeInfo.icon;

                return (
                  <div
                    key={index}
                    className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <IconComponent size={24} className={typeInfo.color} />
                        <div>
                          <p className="font-medium text-gray-900">
                            {fileStatus.file.name}
                          </p>
                          <p className="text-sm text-gray-600">
                            {typeInfo.label} • {(fileStatus.file.size / 1024).toFixed(1)} KB
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3">
                        {/* Status Icon */}
                        {fileStatus.status === 'uploading' && (
                          <Loader2 size={20} className="animate-spin text-blue-600" />
                        )}
                        {fileStatus.status === 'ai_processing' && (
                          <Brain size={20} className="animate-pulse text-purple-600" />
                        )}
                        {fileStatus.status === 'analyzing' && (
                          <Loader2 size={20} className="animate-spin text-purple-600" />
                        )}
                        {fileStatus.status === 'storing' && (
                          <Zap size={20} className="animate-pulse text-orange-600" />
                        )}
                        {fileStatus.status === 'completed' && (
                          <CheckCircle size={20} className="text-green-600" />
                        )}
                        {fileStatus.status === 'error' && (
                          <AlertCircle size={20} className="text-red-600" />
                        )}

                        {/* Remove Button */}
                        <button
                          onClick={() => removeFile(index)}
                          className="p-1 hover:bg-gray-200 rounded transition-colors"
                        >
                          <X size={16} className="text-gray-500" />
                        </button>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    {fileStatus.status !== 'completed' && fileStatus.status !== 'error' && (
                      <div className="mt-3">
                        <div className="flex justify-between text-sm text-gray-600 mb-1">
                          <span>{fileStatus.message}</span>
                          <span>{fileStatus.progress}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${fileStatus.progress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Error Message */}
                    {fileStatus.status === 'error' && fileStatus.error && (
                      <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-700">
                        {fileStatus.error}
                      </div>
                    )}

                    {/* Success Message */}
                    {fileStatus.status === 'completed' && (
                      <div className="mt-3 space-y-3">
                        <div className="p-3 bg-green-50 border border-green-200 rounded text-sm text-green-700">
                          {fileStatus.message}
                        </div>

                        {/* Analysis Results */}
                        {fileStatus.analysisResult && (
                          <div className="p-3 bg-blue-50 border border-blue-200 rounded">
                            <div className="flex items-center space-x-2 mb-2">
                              <Brain size={16} className="text-blue-600" />
                              <span className="text-sm font-medium text-blue-800">AI Analysis</span>
                            </div>
                            <div className="text-sm text-blue-700">
                              <p><strong>Title:</strong> {fileStatus.analysisResult.title}</p>
                              <p><strong>Summary:</strong> {fileStatus.analysisResult.summary}</p>
                              <p><strong>Tags:</strong> {fileStatus.analysisResult.tags?.join(', ')}</p>
                            </div>
                          </div>
                        )}

                        {/* Merge Suggestions */}
                        {fileStatus.mergeSuggestions && fileStatus.mergeSuggestions.length > 0 && (
                          <div className="p-3 bg-yellow-50 border border-yellow-200 rounded">
                            <div className="flex items-center space-x-2 mb-2">
                              <Merge size={16} className="text-yellow-600" />
                              <span className="text-sm font-medium text-yellow-800">Merge Suggestions</span>
                            </div>
                            <div className="space-y-2">
                              {fileStatus.mergeSuggestions.map((suggestion, idx) => (
                                <div key={idx} className="text-sm text-yellow-700 p-2 bg-yellow-100 rounded">
                                  <p><strong>Similar file:</strong> {suggestion.target_title}</p>
                                  <p><strong>Similarity:</strong> {(suggestion.similarity * 100).toFixed(1)}%</p>
                                  <p><strong>Strategy:</strong> {suggestion.strategy}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Synapse Insights */}
                        {fileStatus.synapseInsights && fileStatus.synapseInsights.length > 0 && (
                          <div className="p-3 bg-purple-50 border border-purple-200 rounded">
                            <div className="flex items-center space-x-2 mb-2">
                              <Lightbulb size={16} className="text-purple-600" />
                              <span className="text-sm font-medium text-purple-800">Synapse Insights</span>
                            </div>
                            <div className="text-sm text-purple-700">
                              <p>Found {fileStatus.synapseInsights.length} insights from your project knowledge base.</p>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-6 flex justify-end space-x-3">
          <button
            onClick={handleClose}
            className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
