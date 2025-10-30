import type { BootstrapKnowledgeFile } from '../types/bootstrap';
import type {
    SynapseChatMessage,
    SynapseKnowledgeChatSession
} from '../types/synapse-knowledge-chat';
import { SynapseGeminiClient } from './SynapseGeminiClient';
import { supabase } from './supabase';

export class SynapseKnowledgeChatService {
  static async initializeSession(bootstrapSessionId: string): Promise<SynapseKnowledgeChatSession> {
    return {
      sessionId: bootstrapSessionId,
      conversationHistory: [],
      uploadedFiles: [],
      extractedTemplates: [],
      currentScreen: 'conversation',
      currentRefinementIndex: 0
    };
  }

  static async sendMessage(
    sessionId: string,
    message: string,
    conversationHistory: SynapseChatMessage[]
  ): Promise<SynapseChatMessage> {
    const history = [
      ...conversationHistory.map(m => ({ role: m.role, parts: [ { text: m.content } ] })),
      { role: 'user', parts: [ { text: message } ] }
    ];

    const result = await SynapseGeminiClient.generateContentWithFunctions(history, 0.2);
    const assistantMessage: SynapseChatMessage = {
      role: 'assistant',
      content: result.text || (result.functionCall ? JSON.stringify(result.functionCall) : ''),
      timestamp: new Date().toISOString(),
      functionCall: result.functionCall
    };
    return assistantMessage;
  }

  static async processFileUpload(
    sessionId: string,
    filename: string,
    content: string,
    conversationHistory: SynapseChatMessage[]
  ): Promise<{ template: BootstrapKnowledgeFile; rawFileId: string }>
  {
    // 1) Store raw upload
    const rawFileId = await this.storeRawUpload(sessionId, filename, content);

    // 2) Gather minimal project context from bootstrap session (steps 1 & 2)
    const { data: session, error } = await supabase
      .from('project_bootstrap_sessions')
      .select('project_name, mission_statement, high_level_goals')
      .eq('id', sessionId)
      .single();
    if (error) throw error;

    // 3) Ask Gemini to extract a template
    const template = await SynapseGeminiClient.extractTemplateFromFile(
      filename,
      content,
      {
        name: session?.project_name,
        missionStatement: session?.mission_statement,
        goals: session?.high_level_goals || []
      }
    );
    return { template, rawFileId };
  }

  static async refineUserKnowledgeContent(
    rawContent: string,
    template: BootstrapKnowledgeFile,
    projectContext: { name?: string; missionStatement?: string; goals?: string[] }
  ): Promise<string> {
    return SynapseGeminiClient.refineRawContentToMarkdown(rawContent, template, projectContext);
  }

  /**
   * Save refined knowledge file to bootstrap session's knowledge_files_data
   * This is used during bootstrap when the project doesn't exist yet.
   * The actual knowledge_files will be created later when the project is created.
   */
  static async saveToBootstrapSession(
    sessionId: string,
    template: BootstrapKnowledgeFile,
    refinedContent: string
  ): Promise<void> {
    // Get current knowledge_files_data from session
    const { data: session, error: sessionErr } = await supabase
      .from('project_bootstrap_sessions')
      .select('knowledge_files_data')
      .eq('id', sessionId)
      .single();

    if (sessionErr) throw sessionErr;

    // Merge the new file with existing files (avoid duplicates by slug)
    const existingFiles = (session?.knowledge_files_data || []) as BootstrapKnowledgeFile[];
    const updatedFile: BootstrapKnowledgeFile = {
      ...template,
      currentContent: refinedContent, // Ensure content is saved as string
      sections: [], // Will be generated later during chunking
      chatHistory: template.chatHistory || [],
      frontmatter: {
        ...template.frontmatter,
        synapseGenerated: true, // Mark as generated from Synapse Chat
        synapseGeneratedAt: new Date().toISOString()
      }
    };

    // Ensure currentContent is a string (not object or null)
    if (typeof updatedFile.currentContent !== 'string') {
      updatedFile.currentContent = String(updatedFile.currentContent || '');
    }

    console.log('Saving to bootstrap session:', {
      templateSlug: template.slug,
      templateTitle: template.title,
      contentLength: refinedContent.length,
      contentType: typeof refinedContent
    });

    // Remove duplicate if exists (same slug), then add updated file
    const filesWithoutDuplicate = existingFiles.filter(f => f.slug !== template.slug);
    const updatedFiles = [...filesWithoutDuplicate, updatedFile];

    // Save to session
    const { error: updateErr } = await supabase
      .from('project_bootstrap_sessions')
      .update({
        knowledge_files_data: updatedFiles,
        knowledge_files_saved_at: new Date().toISOString()
      })
      .eq('id', sessionId);

    if (updateErr) throw updateErr;
  }

  /**
   * Save refined knowledge file and trigger chunking (for non-bootstrap contexts)
   * This creates actual knowledge_files in the database.
   * @deprecated Use saveToBootstrapSession during bootstrap flow
   */
  static async saveAndTriggerChunking(
    sessionId: string,
    template: BootstrapKnowledgeFile,
    refinedContent: string
  ): Promise<{ fileId: string; knowledgeFile: any }>
  {
    // Get session to link project
    const { data: session, error: sessionErr } = await supabase
      .from('project_bootstrap_sessions')
      .select('project_name, created_project_id')
      .eq('id', sessionId)
      .single();
    if (sessionErr) throw sessionErr;
    if (!session?.created_project_id) {
      // Allow saving even if a project does not exist yet? For now, require project.
      throw new Error('Project not created yet. Cannot save knowledge file.');
    }

    // Create knowledge file
    const { data: file, error: fileErr } = await supabase
      .from('knowledge_files')
      .insert({
        project_id: session.created_project_id,
        title: template.title,
        content: refinedContent,
        file_type: 'text/markdown',
        processing_status: 'pending',
        tags: [template.category],
        summary: template.description
      })
      .select()
      .single();
    if (fileErr || !file) throw fileErr || new Error('Failed to create knowledge file');

    // Trigger chunking (edge function)
    const { error: fnErr } = await supabase.functions.invoke('generate-chunks-stream', {
      body: { knowledgeFileId: file.id, forceRegenerate: true }
    });
    if (fnErr) {
      // Non-fatal; the UI can inform user chunking will run later
      console.error('Failed to trigger chunk generation:', fnErr);
    }

    return { fileId: file.id, knowledgeFile: file };
  }

  static async storeRawUpload(sessionId: string, filename: string, content: string): Promise<string> {
    const { data, error } = await supabase
      .from('bootstrap_raw_uploads')
      .insert({ session_id: sessionId, filename, raw_content: content })
      .select('id')
      .single();
    if (error) throw error;
    return data.id as string;
  }
}



