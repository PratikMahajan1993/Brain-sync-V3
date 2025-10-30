/**
 * Knowledge File Version Manager
 * Provides versioning functionality and diff viewer for knowledge files
 */

import React, { useEffect, useState } from 'react';
import { supabase } from '../services/supabase';
import { DiffViewer } from './DiffViewer';

interface KnowledgeFileVersion {
  id: string;
  title: string;
  content: string;
  version: number;
  created_at: string;
  updated_at: string;
  created_by: string;
  metadata: any;
  change_summary?: string;
}

interface KnowledgeFileVersionManagerProps {
  fileId: string;
  onClose: () => void;
}

export const KnowledgeFileVersionManager: React.FC<KnowledgeFileVersionManagerProps> = ({
  fileId,
  onClose
}) => {
  const [versions, setVersions] = useState<KnowledgeFileVersion[]>([]);
  const [selectedVersion, setSelectedVersion] = useState<KnowledgeFileVersion | null>(null);
  const [compareVersion, setCompareVersion] = useState<KnowledgeFileVersion | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadVersions();
  }, [fileId]);

  const loadVersions = async () => {
    try {
      setIsLoading(true);

      // Get all versions of the file (including current and historical)
      const { data, error } = await supabase
        .from('knowledge_files')
        .select(`
          id,
          title,
          content,
          version,
          created_at,
          updated_at,
          created_by,
          metadata,
          change_summary
        `)
        .or(`id.eq.${fileId},version_parent.eq.${fileId}`)
        .order('version', { ascending: false });

      if (error) throw error;

      setVersions(data || []);
      if (data && data.length > 0) {
        setSelectedVersion(data[0]); // Most recent version
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const createNewVersion = async (newContent: string, changeSummary: string) => {
    try {
      const currentFile = versions[0];
      if (!currentFile) return;

      // Create new version
      const { data, error } = await supabase
        .from('knowledge_files')
        .insert({
          project_id: currentFile.project_id,
          title: currentFile.title,
          content: newContent,
          file_type: currentFile.file_type,
          file_size: newContent.length,
          version: currentFile.version + 1,
          version_parent: fileId,
          metadata: {
            ...currentFile.metadata,
            change_summary,
            versioned_from: fileId,
            versioned_at: new Date().toISOString()
          },
          change_summary,
          processing_status: 'completed'
        })
        .select()
        .single();

      if (error) throw error;

      // Update chunks for new version
      await updateChunksForNewVersion(data.id, newContent);

      // Reload versions
      await loadVersions();

      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const updateChunksForNewVersion = async (newFileId: string, content: string) => {
    try {
      // Delete old chunks
      await supabase
        .from('knowledge_chunks')
        .delete()
        .eq('knowledge_file_id', newFileId);

      // Create new chunks (simplified - in production, use semantic chunking)
      const chunkSize = 2000;
      const chunks = [];

      for (let i = 0; i < content.length; i += chunkSize) {
        chunks.push({
          knowledge_file_id: newFileId,
          chunk_index: Math.floor(i / chunkSize),
          content: content.slice(i, i + chunkSize),
          metadata: {
            chunkType: 'versioned',
            version: 'new'
          }
        });
      }

      // Insert new chunks
      await supabase
        .from('knowledge_chunks')
        .insert(chunks);

    } catch (err) {
      console.error('Error updating chunks for new version:', err);
    }
  };

  const restoreVersion = async (version: KnowledgeFileVersion) => {
    try {
      // Create a new version with the restored content
      await createNewVersion(
        version.content,
        `Restored from version ${version.version}`
      );
    } catch (err) {
      setError(err.message);
    }
  };

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-center">Loading versions...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-11/12 h-5/6 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-xl font-semibold">File Version Manager</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 flex">
          {/* Version List */}
          <div className="w-1/3 border-r p-4">
            <h3 className="font-medium mb-3">Versions</h3>
            <div className="space-y-2">
              {versions.map((version) => (
                <div
                  key={version.id}
                  className={`p-3 rounded cursor-pointer border ${selectedVersion?.id === version.id
                      ? 'bg-blue-100 border-blue-300'
                      : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                    }`}
                  onClick={() => setSelectedVersion(version)}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium">v{version.version}</span>
                    <span className="text-xs text-gray-500">
                      {new Date(version.updated_at).toLocaleDateString()}
                    </span>
                  </div>
                  {version.change_summary && (
                    <p className="text-sm text-gray-600 mt-1">
                      {version.change_summary}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Diff Viewer */}
          <div className="flex-1 p-4">
            {selectedVersion && (
              <div className="h-full flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-medium">
                    Version {selectedVersion.version} Content
                  </h3>
                  <div className="flex space-x-2">
                    <select
                      value={compareVersion?.id || ''}
                      onChange={(e) => {
                        const version = versions.find(v => v.id === e.target.value);
                        setCompareVersion(version || null);
                      }}
                      className="px-3 py-1 border rounded"
                    >
                      <option value="">Select version to compare</option>
                      {versions
                        .filter(v => v.id !== selectedVersion.id)
                        .map((version) => (
                          <option key={version.id} value={version.id}>
                            v{version.version}
                          </option>
                        ))}
                    </select>
                    <button
                      onClick={() => restoreVersion(selectedVersion)}
                      className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700"
                    >
                      Restore
                    </button>
                  </div>
                </div>

                <div className="flex-1 border rounded">
                  {compareVersion ? (
                    <DiffViewer
                      original={compareVersion.content}
                      modified={selectedVersion.content}
                      originalTitle={`Version ${compareVersion.version}`}
                      modifiedTitle={`Version ${selectedVersion.version}`}
                    />
                  ) : (
                    <div className="p-4 h-full overflow-auto">
                      <pre className="whitespace-pre-wrap text-sm">
                        {selectedVersion.content}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {error && (
          <div className="p-4 bg-red-100 border-t border-red-300">
            <p className="text-red-700">{error}</p>
          </div>
        )}
      </div>
    </div>
  );
};
