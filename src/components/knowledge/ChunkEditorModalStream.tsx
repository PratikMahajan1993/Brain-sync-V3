import React, { useEffect, useState } from 'react';
import type { ChunkData } from '../../types/qna-bootstrap';
import { StreamingMarkdownRenderer } from '../common/StreamingMarkdownRenderer';

interface ChunkEditorModalStreamProps {
  chunk: ChunkData;
  onSave: (editedChunk: ChunkData) => void;
  onClose: () => void;
}

export const ChunkEditorModalStream: React.FC<ChunkEditorModalStreamProps> = ({
  chunk,
  onSave,
  onClose
}) => {
  const [content, setContent] = useState(chunk.content);
  const [title, setTitle] = useState(chunk.metadata?.title || '');
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    setContent(chunk.content);
    setTitle(chunk.metadata?.title || '');
  }, [chunk]);

  const handleSave = () => {
    const editedChunk: ChunkData = {
      ...chunk,
      content,
      metadata: {
        ...chunk.metadata,
        title: title || chunk.metadata?.title,
        edited: true,
        editedAt: new Date().toISOString()
      }
    };

    onSave(editedChunk);
  };

  const handleCancel = () => {
    setContent(chunk.content);
    setTitle(chunk.metadata?.title || '');
    setIsEditing(false);
  };

  const wordCount = content.split(/\s+/).length;
  const charCount = content.length;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-6xl w-full mx-4 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">
              Edit Chunk: {title || `Chunk ${chunk.index + 1}`}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 flex overflow-hidden">
          {/* Editor Panel */}
          <div className="flex-1 flex flex-col border-r border-gray-200">
            <div className="p-4 border-b border-gray-200">
              <div className="flex items-center space-x-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter chunk title..."
                  />
                </div>
                <div className="text-sm text-gray-500">
                  {wordCount} words, {charCount} chars
                </div>
              </div>
            </div>

            <div className="flex-1 p-4">
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full h-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm resize-none"
                placeholder="Enter chunk content..."
              />
            </div>
          </div>

          {/* Preview Panel */}
          <div className="flex-1 flex flex-col">
            <div className="p-4 border-b border-gray-200">
              <h3 className="text-sm font-medium text-gray-700">Preview</h3>
            </div>

            <div className="flex-1 p-4 overflow-y-auto">
              <div className="prose prose-sm max-w-none">
                <StreamingMarkdownRenderer
                  content={content}
                  isStreaming={false}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-500">
              {wordCount < 100 && (
                <span className="text-yellow-600">⚠️ Chunk may be too short</span>
              )}
              {wordCount > 800 && (
                <span className="text-red-600">⚠️ Chunk may be too long</span>
              )}
              {wordCount >= 100 && wordCount <= 800 && (
                <span className="text-green-600">✅ Good length</span>
              )}
            </div>

            <div className="flex space-x-3">
              <button
                onClick={handleCancel}
                className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
