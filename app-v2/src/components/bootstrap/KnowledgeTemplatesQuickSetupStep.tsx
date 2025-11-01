import { Edit3, Loader2, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import type { BootstrapKnowledgeFile } from '@shared/types/bootstrap';
import { useBootstrapStore } from '../../stores/useBootstrapStore';
import { useToastStore } from '../../stores/useToastStore';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';

interface KnowledgeTemplatesQuickSetupStepProps {
  onValidityChange: (isValid: boolean) => void;
}

export const KnowledgeTemplatesQuickSetupStep: React.FC<KnowledgeTemplatesQuickSetupStepProps> = ({
  onValidityChange,
}) => {
  const {
    currentSession,
    updateSession,
    loading,
  } = useBootstrapStore();
  const { addToast } = useToastStore();

  const [selectedFiles, setSelectedFiles] = useState<BootstrapKnowledgeFile[]>(
    (currentSession?.knowledge_files_data || []) as BootstrapKnowledgeFile[]
  );
  const [aiSuggestedTemplates, setAiSuggestedTemplates] = useState<BootstrapKnowledgeFile[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  // Check validity
  useEffect(() => {
    const isValid = selectedFiles.length > 0;
    onValidityChange(isValid);
  }, [selectedFiles, onValidityChange]);

  // Initialize: Generate AI templates if none exist
  useEffect(() => {
    if (!currentSession?.id || selectedFiles.length > 0) return;

    const initialize = async () => {
      if (aiSuggestedTemplates.length === 0) {
        await generateAiTemplates();
      }
    };

    initialize();
  }, [currentSession?.id]);

  const generateAiTemplates = async () => {
    if (!currentSession?.id) return;

    setIsGenerating(true);
    setError(null);

    try {
      const { GeminiBootstrapClient } = await import('@shared/services/GeminiBootstrapClient');

      if (!currentSession.project_name || !currentSession.mission_statement) {
        throw new Error('Project settings must be completed first');
      }

      const templates = await GeminiBootstrapClient.generateKnowledgeFileTemplates(
        {
          name: currentSession.project_name,
          description: currentSession.project_description || '',
          missionStatement: currentSession.mission_statement,
          goals: currentSession.high_level_goals || [],
          initialPrompt: currentSession.initial_prompt || '',
          recommendedAreas: currentSession.gemini_initial_analysis?.recommendedKnowledgeAreas || [],
        },
        currentSession.id,
        selectedFiles
      );

      setAiSuggestedTemplates(templates);
      addToast('AI templates generated!', 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate templates';
      setError(message);
      addToast(message, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const addAiTemplate = (template: BootstrapKnowledgeFile) => {
    if (selectedFiles.some(f => f.slug === template.slug)) {
      addToast('Template already added', 'info');
      return;
    }
    setSelectedFiles(prev => [...prev, { ...template, chatHistory: [], currentContent: '' }]);
  };

  const removeTemplate = (slug: string) => {
    setSelectedFiles(prev => prev.filter(f => f.slug !== slug));
  };

  const editTemplate = (slug: string, updates: Partial<BootstrapKnowledgeFile>) => {
    setSelectedFiles(prev =>
      prev.map(f => (f.slug === slug ? { ...f, ...updates } : f))
    );
  };

  const addCustomTemplate = () => {
    const newTemplate: BootstrapKnowledgeFile = {
      slug: `custom-${Date.now()}`,
      title: 'New Template',
      category: 'other',
      description: 'Custom template',
      frontmatter: {},
      sections: [],
      chatHistory: [],
      currentContent: '',
    };
    setSelectedFiles(prev => [...prev, newTemplate]);
  };

  const handleSave = async () => {
    if (!currentSession?.id) return;

    try {
      const { BootstrapSessionService } = await import('@shared/services/BootstrapSessionService');
      await BootstrapSessionService.saveStep3Data(currentSession.id, selectedFiles);

      await updateSession(currentSession.id, {
        knowledge_files_data: selectedFiles,
        knowledge_files_saved_at: new Date().toISOString(),
      });

      addToast('Templates saved!', 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save templates';
      addToast(message, 'error');
    }
  };

  // Filter AI suggestions
  const filteredAiSuggestions = aiSuggestedTemplates.filter(template => {
    const matchesSearch = searchQuery === '' ||
      template.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      template.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === '' || template.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = Array.from(new Set(aiSuggestedTemplates.map(t => t.category)));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-text mb-1">Knowledge File Templates</h3>
          <p className="text-sm text-textMuted">
            Select templates from AI suggestions or create custom ones. You'll generate content for these in the next step.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={handleSave}
          disabled={selectedFiles.length === 0 || loading}
        >
          Save Templates
        </Button>
      </div>

      {error && (
        <div className="p-4 bg-danger/10 border border-danger/30 rounded-lg">
          <p className="text-sm text-danger">{error}</p>
        </div>
      )}

      {/* Three-column layout */}
      <div className="grid grid-cols-3 gap-6 h-[600px]">
        {/* Column 1: AI Suggested */}
        <div className="flex flex-col border border-border rounded-lg bg-surface-2 p-4">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-md font-semibold text-text flex items-center">
              <Sparkles className="w-4 h-4 mr-2 text-brand-500" />
              AI Suggested
            </h4>
            <Button
              variant="secondary"
              size="sm"
              onClick={generateAiTemplates}
              disabled={isGenerating || loading}
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                  Generating...
                </>
              ) : (
                'Regenerate'
              )}
            </Button>
          </div>

          {/* Filters */}
          <div className="space-y-2 mb-4">
            <Input
              placeholder="Search templates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="text-sm"
            />
            {categories.length > 0 && (
              <Select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                options={[
                  { value: '', label: 'All Categories' },
                  ...categories.map(cat => ({ value: cat, label: cat.charAt(0).toUpperCase() + cat.slice(1) }))
                ]}
                className="text-sm"
              />
            )}
          </div>

          {/* Templates List */}
          <div className="flex-1 overflow-y-auto space-y-3">
            {isGenerating ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-brand-500" />
              </div>
            ) : filteredAiSuggestions.length === 0 ? (
              <div className="text-center py-8 text-textMuted text-sm">
                {aiSuggestedTemplates.length === 0
                  ? 'Click "Regenerate" to generate AI suggestions'
                  : 'No templates match your filters'}
              </div>
            ) : (
              filteredAiSuggestions.map((template, index) => (
                <Card
                  key={index}
                  className="hover:border-brand-500/50 transition-colors cursor-pointer"
                  onClick={() => addAiTemplate(template)}
                >
                  <CardContent className="p-3">
                    <div className="space-y-2">
                      <h5 className="font-medium text-text text-sm">{template.title}</h5>
                      <p className="text-xs text-textMuted line-clamp-2">{template.description}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-textMuted bg-surface px-2 py-1 rounded">
                          {template.category}
                        </span>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            addAiTemplate(template);
                          }}
                          className="h-6 px-2"
                        >
                          <Plus className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>

        {/* Column 2: Template Library (Placeholder - can be expanded later) */}
        <div className="flex flex-col border border-border rounded-lg bg-surface-2 p-4">
          <h4 className="text-md font-semibold text-text mb-4">Template Library</h4>
          <div className="flex-1 flex items-center justify-center text-textMuted text-sm">
            <div className="text-center">
              <p className="mb-2">Template Library</p>
              <p className="text-xs opacity-75">Coming soon</p>
            </div>
          </div>
        </div>

        {/* Column 3: Selected Templates */}
        <div className="flex flex-col border border-border rounded-lg bg-surface-2 p-4">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-md font-semibold text-text">
              Selected ({selectedFiles.length})
            </h4>
            <Button
              variant="secondary"
              size="sm"
              onClick={addCustomTemplate}
            >
              <Plus className="w-3 h-3 mr-1" />
              Custom
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3">
            {selectedFiles.length === 0 ? (
              <div className="text-center py-8 text-textMuted text-sm">
                Add templates from AI suggestions or create custom ones
              </div>
            ) : (
              selectedFiles.map((file, index) => (
                <Card key={file.slug || index} className="border-brand-500/30">
                  <CardContent className="p-3">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h5 className="font-medium text-text text-sm">{file.title}</h5>
                          <p className="text-xs text-textMuted line-clamp-1 mt-1">{file.description}</p>
                        </div>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => removeTemplate(file.slug)}
                          className="h-6 w-6 p-0"
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-textMuted bg-surface px-2 py-1 rounded">
                          {file.category}
                        </span>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            // TODO: Open edit modal
                            const newTitle = prompt('Edit title:', file.title);
                            if (newTitle) {
                              editTemplate(file.slug, { title: newTitle });
                            }
                          }}
                          className="h-6 px-2"
                        >
                          <Edit3 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

