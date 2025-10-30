import React, { useState } from 'react';
import { useNavigation } from '../../contexts/NavigationContext';
import { ChunkStreamService } from '../../services/ChunkStreamService';
import { FileContentGenerationService } from '../../services/FileContentGenerationService';
import { supabase } from '../../services/supabase';
import type { KnowledgeFileTemplate } from '../../types/qna-bootstrap';

export const KnowledgeFileChunkingTest: React.FC = () => {
  const { navigateToWorkspace } = useNavigation();
  const [isGenerating, setIsGenerating] = useState(false);
  const [isChunking, setIsChunking] = useState(false);
  const [generatedContent, setGeneratedContent] = useState('');
  const [savedFileId, setSavedFileId] = useState<string | null>(null);
  const [savedProjectId, setSavedProjectId] = useState<string | null>(null);
  const [chunkProgress, setChunkProgress] = useState(0);
  const [chunkStatus, setChunkStatus] = useState('');
  const [chunks, setChunks] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  const testTemplate: KnowledgeFileTemplate = {
    title: 'Test AI Integration Strategy',
    category: 'architecture',
    description: 'A test knowledge file for verifying the chunking pipeline'
  };

  const projectContext = {
    projectName: 'Test Project',
    projectMission: 'Testing the knowledge file chunking system',
    projectDescription: 'A test project to verify chunking functionality',
    coreFeatures: ['AI Integration', 'RAG System'],
    targetAudience: 'Developers'
  };

  const handleGenerateContent = async () => {
    setIsGenerating(true);
    setError(null);
    setGeneratedContent('');
    setSavedFileId(null);
    setChunks([]);

    try {
      await FileContentGenerationService.generateFileContent(
        testTemplate,
        projectContext,
        (chunk) => {
          setGeneratedContent(prev => prev + chunk);
        },
        async (fullContent) => {
          console.log('✅ Content generation complete, length:', fullContent.length);
          setIsGenerating(false);

          // Automatically save the file and trigger chunking
          await handleSaveAndChunk(fullContent);
        },
        (err) => {
          console.error('Content generation error:', err);
          setError(`Failed to generate content: ${err.message}`);
          setIsGenerating(false);
        }
      );
    } catch (err) {
      console.error('Generation error:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
      setIsGenerating(false);
    }
  };

  const handleSaveAndChunk = async (content: string) => {
    if (!content) {
      setError('No content to save');
      return;
    }

    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('No authenticated user');
      }

      // Get or create test project
      let projectId = savedProjectId;

      if (!projectId) {
        // Try to find existing test project
        const { data: existingProjects } = await supabase
          .from('projects')
          .select('id')
          .eq('name', 'Chunking Test Project')
          .eq('owner_id', user.id)
          .limit(1);

        if (existingProjects && existingProjects.length > 0) {
          projectId = existingProjects[0].id;
          setSavedProjectId(projectId);
          console.log('✅ Reusing existing test project:', projectId);
        } else {
          // Create a temporary project for testing
          const { data: project, error: projectError } = await supabase
            .from('projects')
            .insert({
              name: 'Chunking Test Project',
              description: 'Temporary test project',
              owner_id: user.id
            })
            .select('id')
            .single();

          if (projectError || !project) {
            throw new Error(`Failed to create test project: ${projectError?.message}`);
          }

          projectId = project.id;
          setSavedProjectId(projectId);
          console.log('✅ Created new test project:', projectId);
        }
      }

      // Save knowledge file
      const { data: file, error: fileError } = await supabase
        .from('knowledge_files')
        .insert({
          project_id: projectId,
          title: testTemplate.title,
          content: content,
          file_type: 'text/markdown',
          processing_status: 'pending_chunks',
          chunk_count: 0,
          embedding_model: 'gemini-embedding-001',
          embedding_dimensions: 3072,
          tags: [testTemplate.category],
          summary: testTemplate.description,
          created_by: user.id
        })
        .select('id')
        .single();

      if (fileError || !file) {
        throw new Error(`Failed to save knowledge file: ${fileError?.message}`);
      }

      console.log('✅ Knowledge file saved:', file.id);
      setSavedFileId(file.id);

      // Generate embeddings for the file
      try {
        const { EmbeddingService } = await import('../../services/EmbeddingService');
        const { embedding } = await EmbeddingService.generateEmbedding(content, { dimensions: 3072 });
        await supabase
          .from('knowledge_files')
          .update({ embedding, embedding_small: embedding.slice(0, 1024) })
          .eq('id', file.id);
        console.log('✅ File embedding generated');
      } catch (embedErr) {
        console.error('Failed to generate file embedding:', embedErr);
      }

      // Trigger chunking
      await handleChunkGeneration(file.id);

    } catch (err) {
      console.error('Save error:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
    }
  };

  const handleChunkGeneration = async (fileId: string) => {
    setIsChunking(true);
    setError(null);
    setChunks([]);
    setChunkProgress(0);

    try {
      await ChunkStreamService.streamChunkGeneration(
        fileId,
        (status, progress) => {
          setChunkProgress(progress);
          setChunkStatus(`${status} (${progress}%)`);
          console.log(`Chunk progress: ${status} - ${progress}%`);
        },
        (chunk, index, total) => {
          console.log(`Received chunk ${index}/${total}:`, chunk.metadata?.title);
          setChunks(prev => [...prev, chunk]);
        },
        async (allChunks) => {
          console.log(`✅ Chunk generation complete: ${allChunks.length} chunks`);
          setChunks(allChunks);

          // Note: The edge function already saves chunks to the database
          // and updates the file status, so we don't need to do it again here
          console.log('✅ Chunks were already saved by the edge function');

          setChunkStatus(`Complete - ${allChunks.length} chunks created`);
          setIsChunking(false);
        },
        (err) => {
          console.error('Chunk generation error:', err);
          setError(`Chunk generation failed: ${err.message}`);
          setIsChunking(false);
        }
      );
    } catch (err) {
      console.error('Chunk error:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
      setIsChunking(false);
    }
  };

  const handleDelete = async () => {
    if (!savedFileId) return;

    try {
      // Delete chunks first
      const { error: chunksError } = await supabase
        .from('knowledge_chunks')
        .delete()
        .eq('knowledge_file_id', savedFileId);

      if (chunksError) {
        console.error('Error deleting chunks:', chunksError);
      } else {
        console.log('✅ Chunks deleted');
      }

      // Delete knowledge file
      const { error: fileError } = await supabase
        .from('knowledge_files')
        .delete()
        .eq('id', savedFileId);

      if (fileError) {
        throw fileError;
      }

      console.log('✅ Test file deleted');
      setSavedFileId(null);
      setGeneratedContent('');
      setChunks([]);
      setChunkProgress(0);
      setChunkStatus('');
      setError(null);

      // Show success message
      alert('✅ Test file and chunks deleted successfully');
    } catch (err) {
      console.error('Delete error:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete');
    }
  };

  const handleCleanup = async () => {
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('No authenticated user');
      }

      // Find all test projects
      const { data: testProjects } = await supabase
        .from('projects')
        .select('id')
        .eq('name', 'Chunking Test Project')
        .eq('owner_id', user.id);

      if (testProjects && testProjects.length > 0) {
        // For each test project, delete associated chunks and files
        for (const project of testProjects) {
          // Get all knowledge files for this project
          const { data: files } = await supabase
            .from('knowledge_files')
            .select('id')
            .eq('project_id', project.id);

          if (files) {
            for (const file of files) {
              // Delete chunks
              await supabase
                .from('knowledge_chunks')
                .delete()
                .eq('knowledge_file_id', file.id);

              // Delete file
              await supabase
                .from('knowledge_files')
                .delete()
                .eq('id', file.id);
            }
          }

          // Delete the test project
          await supabase
            .from('projects')
            .delete()
            .eq('id', project.id);
        }

        console.log(`✅ Deleted ${testProjects.length} test project(s)`);
        setSavedProjectId(null);
        alert(`✅ Cleaned up ${testProjects.length} test project(s)`);
      } else {
        alert('No test projects found to clean up');
      }
    } catch (err) {
      console.error('Cleanup error:', err);
      setError(err instanceof Error ? err.message : 'Failed to cleanup');
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-gray-800">Knowledge File Chunking Test</h2>
          <button
            onClick={navigateToWorkspace}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg font-semibold hover:bg-gray-700 transition-colors flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Workspace
          </button>
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800 font-semibold">Error:</p>
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mb-4 flex gap-2">
          <button
            onClick={handleGenerateContent}
            disabled={isGenerating || isChunking}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            {isGenerating ? 'Generating Content...' : isChunking ? 'Chunking in Progress...' : '1. Generate Test Content'}
          </button>

          <button
            onClick={handleCleanup}
            disabled={isGenerating || isChunking}
            className="px-6 py-3 bg-orange-600 text-white rounded-lg font-semibold hover:bg-orange-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            🧹 Clean Up All Test Projects
          </button>
        </div>

        {/* Generated Content Display */}
        {generatedContent && (
          <div className="mb-4">
            <h3 className="text-lg font-semibold mb-2 text-gray-700">Generated Content:</h3>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 max-h-64 overflow-y-auto">
              <pre className="whitespace-pre-wrap text-sm text-gray-700">{generatedContent}</pre>
            </div>
            <p className="text-sm text-gray-600 mt-2">
              Content Length: {generatedContent.length} characters
            </p>
          </div>
        )}

        {/* Chunking Progress */}
        {isChunking && (
          <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-blue-800 font-semibold">Chunking Progress:</span>
              <span className="text-blue-600">{chunkProgress}%</span>
            </div>
            <div className="w-full bg-blue-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${chunkProgress}%` }}
              />
            </div>
            <p className="text-sm text-blue-700 mt-2">{chunkStatus}</p>
          </div>
        )}

        {/* Chunks Display */}
        {chunks.length > 0 && (
          <div className="mb-4">
            <h3 className="text-lg font-semibold mb-2 text-gray-700">
              Generated Chunks: {chunks.length}
            </h3>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {chunks.map((chunk, index) => (
                <div key={index} className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                  <div className="flex items-start justify-between mb-2">
                    <span className="font-semibold text-sm text-gray-700">
                      Chunk {chunk.index || index}
                    </span>
                    <span className="text-xs text-gray-500">
                      {chunk.metadata?.wordCount || 0} words
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 mb-1">
                    Title: {chunk.metadata?.title || 'Untitled'}
                  </p>
                  <p className="text-xs text-gray-500">
                    Type: {chunk.metadata?.chunkType || 'unknown'} |
                    Section: {chunk.metadata?.section || 'N/A'} |
                    Quality: {chunk.metadata?.qualityScore?.toFixed(2) || 'N/A'}
                  </p>
                  <p className="text-xs text-gray-600 mt-2 line-clamp-2">
                    {chunk.content?.substring(0, 200)}...
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Delete Button */}
        {savedFileId && !isChunking && (
          <button
            onClick={handleDelete}
            className="px-6 py-3 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-colors"
          >
            🗑️ Delete Test File & Chunks
          </button>
        )}

        {/* Test Status */}
        {savedFileId && (
          <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-green-800 font-semibold">✅ Test Complete!</p>
            <p className="text-sm text-green-700 mt-1">
              File ID: {savedFileId}
            </p>
            <p className="text-sm text-green-700">
              Check Supabase for chunks in the knowledge_chunks table
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

