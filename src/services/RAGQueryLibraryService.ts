/**
 * RAG Query Library Service
 * Manages the query library including predefined and custom queries
 */

import type { QueryCategory, QueryLibraryItem } from '../types/rag-testing';
import { supabase } from './supabase';

export class RAGQueryLibraryService {
  /**
   * Get all queries for a project (predefined + custom)
   */
  static async getQueries(projectId: string): Promise<QueryLibraryItem[]> {
    try {
      const { data, error } = await supabase
        .from('rag_query_library')
        .select('*')
        .eq('project_id', projectId)
        .order('category', { ascending: true })
        .order('subcategory', { ascending: true });

      if (error) {
        console.error('Error fetching queries:', error);
        throw new Error(`Failed to fetch queries: ${error.message}`);
      }

      return (data || []).map(item => ({
        id: item.id,
        projectId: item.project_id,
        queryText: item.query_text,
        category: item.category,
        subcategory: item.subcategory,
        isPredefined: item.is_predefined,
        createdBy: item.created_by,
        createdAt: new Date(item.created_at),
        updatedAt: new Date(item.updated_at)
      }));
    } catch (error) {
      console.error('RAGQueryLibraryService.getQueries error:', error);
      throw error;
    }
  }

  /**
   * Add a custom query to the library
   */
  static async addQuery(
    projectId: string,
    queryText: string,
    category: string,
    subcategory?: string,
    userId?: string
  ): Promise<QueryLibraryItem> {
    try {
      const { data, error } = await supabase
        .from('rag_query_library')
        .insert({
          project_id: projectId,
          query_text: queryText,
          category,
          subcategory: subcategory || null,
          is_predefined: false,
          created_by: userId || null
        })
        .select()
        .single();

      if (error) {
        console.error('Error adding query:', error);
        throw new Error(`Failed to add query: ${error.message}`);
      }

      return {
        id: data.id,
        projectId: data.project_id,
        queryText: data.query_text,
        category: data.category,
        subcategory: data.subcategory,
        isPredefined: data.is_predefined,
        createdBy: data.created_by,
        createdAt: new Date(data.created_at),
        updatedAt: new Date(data.updated_at)
      };
    } catch (error) {
      console.error('RAGQueryLibraryService.addQuery error:', error);
      throw error;
    }
  }

  /**
   * Update a custom query
   */
  static async updateQuery(
    queryId: string,
    updates: {
      queryText?: string;
      category?: string;
      subcategory?: string;
    }
  ): Promise<QueryLibraryItem> {
    try {
      const updateData: any = {};
      if (updates.queryText !== undefined) updateData.query_text = updates.queryText;
      if (updates.category !== undefined) updateData.category = updates.category;
      if (updates.subcategory !== undefined) updateData.subcategory = updates.subcategory;

      const { data, error } = await supabase
        .from('rag_query_library')
        .update(updateData)
        .eq('id', queryId)
        .eq('is_predefined', false) // Only allow updating custom queries
        .select()
        .single();

      if (error) {
        console.error('Error updating query:', error);
        throw new Error(`Failed to update query: ${error.message}`);
      }

      return {
        id: data.id,
        projectId: data.project_id,
        queryText: data.query_text,
        category: data.category,
        subcategory: data.subcategory,
        isPredefined: data.is_predefined,
        createdBy: data.created_by,
        createdAt: new Date(data.created_at),
        updatedAt: new Date(data.updated_at)
      };
    } catch (error) {
      console.error('RAGQueryLibraryService.updateQuery error:', error);
      throw error;
    }
  }

  /**
   * Delete a custom query
   */
  static async deleteQuery(queryId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('rag_query_library')
        .delete()
        .eq('id', queryId)
        .eq('is_predefined', false); // Only allow deleting custom queries

      if (error) {
        console.error('Error deleting query:', error);
        throw new Error(`Failed to delete query: ${error.message}`);
      }
    } catch (error) {
      console.error('RAGQueryLibraryService.deleteQuery error:', error);
      throw error;
    }
  }

  /**
   * Get queries organized by category
   */
  static async getQueriesByCategory(projectId: string): Promise<QueryCategory[]> {
    const allQueries = await this.getQueries(projectId);

    // Group by category and subcategory
    const categoriesMap = new Map<string, QueryCategory>();

    for (const query of allQueries) {
      if (!categoriesMap.has(query.category)) {
        categoriesMap.set(query.category, {
          id: query.category.toLowerCase().replace(/\s+/g, '-'),
          name: query.category,
          subcategories: []
        });
      }

      const category = categoriesMap.get(query.category)!;
      const subcatName = query.subcategory || 'General';

      let subcategory = category.subcategories.find(s => s.name === subcatName);
      if (!subcategory) {
        subcategory = {
          id: subcatName.toLowerCase().replace(/\s+/g, '-'),
          name: subcatName,
          queries: []
        };
        category.subcategories.push(subcategory);
      }

      subcategory.queries.push(query.queryText);
    }

    return Array.from(categoriesMap.values());
  }

  /**
   * Initialize predefined queries from RAG_TEST_QUERIES.md structure
   * This should be called once per project to populate the predefined queries
   */
  static async initializePredefinedQueries(
    projectId: string,
    categories: QueryCategory[]
  ): Promise<void> {
    try {
      // Check if predefined queries already exist
      const { data: existing } = await supabase
        .from('rag_query_library')
        .select('id')
        .eq('project_id', projectId)
        .eq('is_predefined', true)
        .limit(1);

      if (existing && existing.length > 0) {
        console.log('Predefined queries already exist for this project');
        return;
      }

      // Insert all predefined queries
      const queriesToInsert: any[] = [];

      for (const category of categories) {
        for (const subcategory of category.subcategories) {
          for (const query of subcategory.queries) {
            queriesToInsert.push({
              project_id: projectId,
              query_text: query,
              category: category.name,
              subcategory: subcategory.name,
              is_predefined: true
            });
          }
        }
      }

      if (queriesToInsert.length > 0) {
        const { error } = await supabase
          .from('rag_query_library')
          .insert(queriesToInsert);

        if (error) {
          console.error('Error initializing predefined queries:', error);
          throw new Error(`Failed to initialize predefined queries: ${error.message}`);
        }

        console.log(`Initialized ${queriesToInsert.length} predefined queries`);
      }
    } catch (error) {
      console.error('RAGQueryLibraryService.initializePredefinedQueries error:', error);
      throw error;
    }
  }
}

