import { Edit3, Filter, Plus, Search, Trash2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAutoSave } from '../../../hooks/useAutoSave';
import { BootstrapSessionService } from '../../../services/BootstrapSessionService';
import { GeminiBootstrapClient } from '../../../services/GeminiBootstrapClient';
import { TemplateLibraryService } from '../../../services/TemplateLibraryService';
import type { BootstrapKnowledgeFile, KnowledgeFileTemplate } from '../../../types/bootstrap';

interface Props {
  sessionId: string;
  projectData: {
    name: string;
    description: string;
    missionStatement: string;
    goals: string[];
    initialPrompt: string;
    recommendedAreas: string[];
    domain?: string;
    industry?: string;
  };
  initialFiles?: BootstrapKnowledgeFile[];
  onNext: () => void;
  onBack: () => void;
}

export const KnowledgeFileTemplatesForm: React.FC<Props> = ({
  sessionId,
  projectData,
  initialFiles = [],
  onNext,
  onBack
}) => {
  const [selectedFiles, setSelectedFiles] = useState<BootstrapKnowledgeFile[]>(initialFiles || []);
  const [aiSuggestedTemplates, setAiSuggestedTemplates] = useState<BootstrapKnowledgeFile[]>([]);
  const [libraryTemplates, setLibraryTemplates] = useState<KnowledgeFileTemplate[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoadingLibrary, setIsLoadingLibrary] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Filter states
  const [selectedIndustry, setSelectedIndustry] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [availableIndustries, setAvailableIndustries] = useState<string[]>([]);
  const [availableCategories, setAvailableCategories] = useState<string[]>([]);

  // Auto-save functionality
  const { isSaving: isAutoSaving } = useAutoSave(selectedFiles, {
    onSave: async (files) => {
      try {
        await BootstrapSessionService.saveStep3Data(sessionId, files);
      } catch (error) {
        console.error('Auto-save failed:', error);
      }
    },
    // Using default delay of 60 seconds (1 minute)
  });

  // Initialize data on mount
  useEffect(() => {
    const initializeData = async () => {
      if (selectedFiles.length === 0 && (!initialFiles || initialFiles.length === 0)) {
        await Promise.all([
          generateAiTemplates(),
          loadLibraryTemplates(),
          loadFilterOptions()
        ]);
      } else if (initialFiles && initialFiles.length > 0) {
        setSelectedFiles(initialFiles);
      }
    };

    initializeData();
  }, []);

  // Load saved data when initialFiles change (when navigating back to this step)
  useEffect(() => {
    if (initialFiles && initialFiles.length > 0) {
      setSelectedFiles(initialFiles);
    }
  }, [initialFiles]);

  const generateAiTemplates = async () => {
    setIsGenerating(true);
    setError(null);

    try {
      // Pass existing files to avoid duplicates
      const templates = await GeminiBootstrapClient.generateKnowledgeFileTemplates(
        projectData,
        sessionId,
        selectedFiles
      );
      setAiSuggestedTemplates(templates);
    } catch (err) {
      console.error('Error generating AI templates:', err);
      setError('Failed to generate AI-suggested templates. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const loadLibraryTemplates = async () => {
    setIsLoadingLibrary(true);
    try {
      const templates = await TemplateLibraryService.getAllTemplates();
      setLibraryTemplates(templates);
    } catch (err) {
      console.error('Error loading library templates:', err);
    } finally {
      setIsLoadingLibrary(false);
    }
  };

  const loadFilterOptions = async () => {
    try {
      const [industries, categories] = await Promise.all([
        TemplateLibraryService.getAvailableIndustries(),
        TemplateLibraryService.getAvailableCategories()
      ]);
      setAvailableIndustries(industries);
      setAvailableCategories(categories);
    } catch (err) {
      console.error('Error loading filter options:', err);
    }
  };

  // Template management functions
  const addAiTemplate = (template: BootstrapKnowledgeFile) => {
    const newTemplate = { ...template, isSelected: true };
    setSelectedFiles(prev => [...prev, newTemplate]);
  };

  const addLibraryTemplate = (template: KnowledgeFileTemplate) => {
    const convertedTemplate: BootstrapKnowledgeFile = {
      slug: template.template_name.toLowerCase().replace(/\s+/g, '-'),
      title: template.template_name,
      category: template.category,
      description: template.template_structure.guidance || '',
      frontmatter: {
        industry: template.industry,
        template_id: template.id,
        is_library_template: true
      },
      sections: template.template_structure.headings.map((heading: string) => ({
        heading,
        content: `# ${heading}\n\n[Content for ${heading} section]`
      })),
      chatHistory: [],
      currentContent: `# ${template.template_name}\n\n${template.template_structure.guidance}\n\n${template.template_structure.headings.map((h: string) => `## ${h}\n\n[Content for ${h} section]`).join('\n\n')}`,
      isSelected: true
    };
    setSelectedFiles(prev => [...prev, convertedTemplate]);

    // Increment use count
    TemplateLibraryService.incrementUseCount(template.id);
  };

  const addCustomTemplate = () => {
    const customTemplate: BootstrapKnowledgeFile = {
      slug: `custom-template-${Date.now()}`,
      title: 'Custom Template',
      category: 'Custom',
      description: 'A custom knowledge file template',
      frontmatter: {
        is_custom_template: true
      },
      sections: [],
      chatHistory: [],
      currentContent: '# Custom Template\n\n[Add your content here]',
      isSelected: true
    };
    setSelectedFiles(prev => [...prev, customTemplate]);
  };

  const removeSelectedTemplate = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const updateSelectedTemplate = (index: number, field: keyof BootstrapKnowledgeFile, value: string) => {
    setSelectedFiles(prev => prev.map((file, i) =>
      i === index ? { ...file, [field]: value } : file
    ));
  };

  const toggleSelectedTemplate = (index: number) => {
    setSelectedFiles(prev => prev.map((file, i) =>
      i === index ? { ...file, isSelected: !file.isSelected } : file
    ));
  };

  // Filter library templates
  const filteredLibraryTemplates = libraryTemplates.filter(template => {
    const matchesIndustry = !selectedIndustry || template.industry === selectedIndustry;
    const matchesCategory = !selectedCategory || template.category === selectedCategory;
    const matchesSearch = !searchQuery ||
      template.template_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      template.template_structure.guidance?.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesIndustry && matchesCategory && matchesSearch;
  });

  const handleSaveAndNext = async () => {
    setIsSaving(true);
    try {
      // Filter to only selected files
      const activeFiles = selectedFiles.filter(file => file.isSelected !== false);

      await BootstrapSessionService.saveStep3Data(sessionId, activeFiles);
      onNext();
    } catch (err) {
      console.error('Error saving templates:', err);
      setError('Failed to save templates. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const canProceed = selectedFiles && selectedFiles.length > 0 && selectedFiles.some(file => file.isSelected !== false);

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="mb-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Knowledge File Templates</h3>
        <p className="text-gray-600">
          Select knowledge files from AI suggestions, template library, or create custom ones.
          Drag templates between columns to organize your project structure.
        </p>
      </div>

      {/* Auto-save indicator */}
      {isAutoSaving && (
        <div className="mb-4 bg-blue-50 border border-blue-200 rounded-lg p-3">
          <div className="flex items-center">
            <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-blue-500" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <span className="text-sm text-blue-700">Auto-saving...</span>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex">
            <svg className="h-5 w-5 text-red-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <div>
              <h3 className="text-sm font-medium text-red-800">Error</h3>
              <p className="text-sm text-red-700 mt-1">{error}</p>
              <button
                onClick={generateAiTemplates}
                className="mt-2 text-sm text-red-600 hover:text-red-800 underline"
              >
                Try again
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Three-column layout */}
      <div className="flex-1 grid grid-cols-3 gap-6 overflow-hidden">
        {/* Column 1: AI Suggested */}
        <div className="flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-lg font-medium text-gray-900">AI Suggested</h4>
            <button
              onClick={generateAiTemplates}
              disabled={isGenerating}
              className="text-sm text-blue-600 hover:text-blue-800 font-medium transition-colors disabled:opacity-50"
            >
              {isGenerating ? 'Generating...' : 'Regenerate'}
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3">
            {isGenerating ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : (
              aiSuggestedTemplates.map((template, index) => (
                <div key={index} className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition-colors">
                  <div className="space-y-2">
                    <h5 className="font-medium text-gray-900">{template.title}</h5>
                    <p className="text-sm text-gray-600">{template.description}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                        {template.category}
                      </span>
                      <button
                        onClick={() => addAiTemplate(template)}
                        className="text-blue-600 hover:text-blue-800 text-sm font-medium transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Column 2: Template Library */}
        <div className="flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-lg font-medium text-gray-900">Template Library</h4>
            <div className="flex items-center space-x-2">
              <Filter className="w-4 h-4 text-gray-400" />
              <select
                value={selectedIndustry}
                onChange={(e) => setSelectedIndustry(e.target.value)}
                className="text-sm border border-gray-300 rounded px-2 py-1"
              >
                <option value="">All Industries</option>
                {availableIndustries.map(industry => (
                  <option key={industry} value={industry}>{industry}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Search */}
          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search templates..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3">
            {isLoadingLibrary ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : (
              filteredLibraryTemplates.map((template) => (
                <div key={template.id} className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition-colors">
                  <div className="space-y-2">
                    <h5 className="font-medium text-gray-900">{template.template_name}</h5>
                    <p className="text-sm text-gray-600">{template.template_structure.guidance}</p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                          {template.category}
                        </span>
                        <span className="text-xs text-gray-500 bg-blue-100 px-2 py-1 rounded">
                          {template.industry}
                        </span>
                      </div>
                      <button
                        onClick={() => addLibraryTemplate(template)}
                        className="text-blue-600 hover:text-blue-800 text-sm font-medium transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Column 3: Selected & Custom */}
        <div className="flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-lg font-medium text-gray-900">Your Knowledge Files</h4>
            <button
              onClick={addCustomTemplate}
              className="text-sm text-green-600 hover:text-green-800 font-medium transition-colors flex items-center"
            >
              <Plus className="w-4 h-4 mr-1" />
              Add Custom
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3">
            {selectedFiles.map((file, index) => (
              <div key={index} className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition-colors">
                <div className="space-y-3">
                  <div className="flex items-start space-x-2">
                    <input
                      type="checkbox"
                      checked={file.isSelected !== false}
                      onChange={() => toggleSelectedTemplate(index)}
                      className="mt-1 h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <div className="flex-1">
                      <input
                        type="text"
                        value={file.title}
                        onChange={(e) => updateSelectedTemplate(index, 'title', e.target.value)}
                        className="w-full font-medium text-gray-900 bg-transparent border-none outline-none"
                        placeholder="Template title"
                      />
                    </div>
                    <button
                      onClick={() => removeSelectedTemplate(index)}
                      className="text-red-600 hover:text-red-800 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div>
                    <input
                      type="text"
                      value={file.category}
                      onChange={(e) => updateSelectedTemplate(index, 'category', e.target.value)}
                      className="w-full text-sm text-gray-600 bg-transparent border-none outline-none"
                      placeholder="Category"
                    />
                  </div>

                  <div>
                    <textarea
                      value={file.description}
                      onChange={(e) => updateSelectedTemplate(index, 'description', e.target.value)}
                      rows={2}
                      className="w-full text-sm text-gray-600 bg-transparent border-none outline-none resize-none"
                      placeholder="Description"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      {file.frontmatter?.is_library_template && (
                        <span className="text-xs text-blue-600 bg-blue-100 px-2 py-1 rounded">
                          Library
                        </span>
                      )}
                      {file.frontmatter?.is_custom_template && (
                        <span className="text-xs text-green-600 bg-green-100 px-2 py-1 rounded">
                          Custom
                        </span>
                      )}
                      {!file.frontmatter?.is_library_template && !file.frontmatter?.is_custom_template && (
                        <span className="text-xs text-purple-600 bg-purple-100 px-2 py-1 rounded">
                          AI Suggested
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => updateSelectedTemplate(index, 'title', file.title)}
                      className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-6 flex justify-between">
        <button
          onClick={onBack}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
        >
          Back
        </button>

        <div className="flex space-x-3">
          <button
            onClick={generateAiTemplates}
            disabled={isGenerating}
            className="px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors disabled:opacity-50"
          >
            {isGenerating ? 'Generating...' : 'Regenerate AI Templates'}
          </button>

          <button
            onClick={handleSaveAndNext}
            disabled={!canProceed || isSaving}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
          >
            {isSaving ? 'Saving...' : 'Next: Generate Content'}
          </button>
        </div>
      </div>
    </div>
  );
};
