import type { BootstrapKnowledgeFile, KnowledgeFileTemplate } from '../types/bootstrap';
import { supabase } from './supabase';

export class TemplateLibraryService {
  /**
   * Fetch industry-specific templates
   */
  static async getIndustryTemplates(industry: string): Promise<KnowledgeFileTemplate[]> {
    try {
      const { data, error } = await supabase
        .from('knowledge_file_templates')
        .select('*')
        .eq('industry', industry)
        .order('use_count', { ascending: false });

      if (error) throw error;
      return (data || []) as KnowledgeFileTemplate[];
    } catch (error) {
      console.error('TemplateLibraryService.getIndustryTemplates error:', error);
      throw error;
    }
  }

  /**
   * Get all available templates
   */
  static async getAllTemplates(): Promise<KnowledgeFileTemplate[]> {
    try {
      const { data, error } = await supabase
        .from('knowledge_file_templates')
        .select('*')
        .order('industry', { ascending: true })
        .order('use_count', { ascending: false });

      if (error) throw error;
      return (data || []) as KnowledgeFileTemplate[];
    } catch (error) {
      console.error('TemplateLibraryService.getAllTemplates error:', error);
      throw error;
    }
  }

  /**
   * Get templates by category
   */
  static async getTemplatesByCategory(category: string): Promise<KnowledgeFileTemplate[]> {
    try {
      const { data, error } = await supabase
        .from('knowledge_file_templates')
        .select('*')
        .eq('category', category)
        .order('use_count', { ascending: false });

      if (error) throw error;
      return (data || []) as KnowledgeFileTemplate[];
    } catch (error) {
      console.error('TemplateLibraryService.getTemplatesByCategory error:', error);
      throw error;
    }
  }

  /**
   * Get default templates
   */
  static async getDefaultTemplates(): Promise<KnowledgeFileTemplate[]> {
    try {
      const { data, error } = await supabase
        .from('knowledge_file_templates')
        .select('*')
        .eq('is_default', true)
        .order('industry', { ascending: true });

      if (error) throw error;
      return (data || []) as KnowledgeFileTemplate[];
    } catch (error) {
      console.error('TemplateLibraryService.getDefaultTemplates error:', error);
      throw error;
    }
  }

  /**
   * Merge AI suggestions with library templates
   */
  static async mergeTemplates(
    aiSuggested: BootstrapKnowledgeFile[],
    selectedLibrary: string[]
  ): Promise<BootstrapKnowledgeFile[]> {
    try {
      // Get selected library templates
      const { data: libraryTemplates, error } = await supabase
        .from('knowledge_file_templates')
        .select('*')
        .in('id', selectedLibrary);

      if (error) throw error;

      // Convert library templates to BootstrapKnowledgeFile format
      const convertedLibraryTemplates: BootstrapKnowledgeFile[] = (libraryTemplates || []).map(template => ({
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
        currentContent: `# ${template.template_name}\n\n${template.template_structure.guidance}\n\n${template.template_structure.headings.map((h: string) => `## ${h}\n\n[Content for ${h} section]`).join('\n\n')}`
      }));

      // Combine AI suggested and library templates
      const mergedTemplates = [...aiSuggested, ...convertedLibraryTemplates];

      // Remove duplicates based on title
      const uniqueTemplates = mergedTemplates.filter((template, index, self) =>
        index === self.findIndex(t => t.title === template.title)
      );

      return uniqueTemplates;
    } catch (error) {
      console.error('TemplateLibraryService.mergeTemplates error:', error);
      throw error;
    }
  }

  /**
   * Increment template use count
   */
  static async incrementUseCount(templateId: string): Promise<void> {
    try {
      // First get the current use count
      const { data: currentData, error: fetchError } = await supabase
        .from('knowledge_file_templates')
        .select('use_count')
        .eq('id', templateId)
        .single();

      if (fetchError) throw fetchError;

      const currentCount = currentData?.use_count || 0;

      // Update with incremented count
      const { error } = await supabase
        .from('knowledge_file_templates')
        .update({
          use_count: currentCount + 1,
          updated_at: new Date().toISOString()
        })
        .eq('id', templateId);

      if (error) throw error;
    } catch (error) {
      console.error('TemplateLibraryService.incrementUseCount error:', error);
      // Don't throw - this is not critical
    }
  }

  /**
   * Get available industries
   */
  static async getAvailableIndustries(): Promise<string[]> {
    try {
      const { data, error } = await supabase
        .from('knowledge_file_templates')
        .select('industry')
        .order('industry');

      if (error) throw error;

      const industries = [...new Set((data || []).map(item => item.industry))];
      return industries;
    } catch (error) {
      console.error('TemplateLibraryService.getAvailableIndustries error:', error);
      throw error;
    }
  }

  /**
   * Get available categories
   */
  static async getAvailableCategories(): Promise<string[]> {
    try {
      const { data, error } = await supabase
        .from('knowledge_file_templates')
        .select('category')
        .order('category');

      if (error) throw error;

      const categories = [...new Set((data || []).map(item => item.category))];
      return categories;
    } catch (error) {
      console.error('TemplateLibraryService.getAvailableCategories error:', error);
      throw error;
    }
  }

  /**
   * Search templates by name or description
   */
  static async searchTemplates(query: string): Promise<KnowledgeFileTemplate[]> {
    try {
      const { data, error } = await supabase
        .from('knowledge_file_templates')
        .select('*')
        .or(`template_name.ilike.%${query}%,template_structure->guidance.ilike.%${query}%`)
        .order('use_count', { ascending: false });

      if (error) throw error;
      return (data || []) as KnowledgeFileTemplate[];
    } catch (error) {
      console.error('TemplateLibraryService.searchTemplates error:', error);
      throw error;
    }
  }
}

