import type { BlueprintRefinement, BootstrapResult, KnowledgeTemplate, ProjectBlueprint } from '../types/bootstrap';
import { BootstrapSessionService } from './BootstrapSessionService';
import { EmbeddingService } from './EmbeddingService';
import { GeminiClient } from './GeminiClient';
import { supabase } from './supabase';

// Generate file hash for deduplication
async function generateFileHash(content: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(content);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export class SynapseBootstrapService {
  static async proposeBlueprint(prompt: string): Promise<ProjectBlueprint> {
    const schema = `
Return ONLY JSON matching this TypeScript type (no markdown fences):
{
  "project": {
    "name": string,
    "missionStatement": string,
    "goals": string[],
    "stakeholders"?: string[],
    "constraints"?: string[],
    "domains"?: string[]
  },
  "knowledgeTemplates": {
    "slug": string,
    "title": string,
    "category": "charter"|"architecture"|"research"|"decision"|"spec"|"process"|"other",
    "description": string,
    "frontmatter": { [k: string]: string|number|boolean|string[] },
    "sections": { "heading": string, "guidance": string }[]
  }[]
}`;
    const sys = `You are an expert project architect. Create a high-quality project blueprint and a coherent set of knowledge file templates suitable for iterative research and design. Keep it concise, practical, and complete.`;
    const user = `${sys}\n\nUser brief:\n${prompt}\n\n${schema}`;
    try {
      const text = await GeminiClient.generateJson(user, 4000);
      const cleaned = text.replace(/```json\s*|```/g, '').trim();
      return JSON.parse(cleaned) as ProjectBlueprint;
    } catch (e) {
      // Fallback to default minimal blueprint
      const name = prompt.slice(0, 40).trim() || 'New Project';
      return {
        project: { name, missionStatement: `Mission: ${prompt}`, goals: ['Define scope'] },
        knowledgeTemplates: this.defaultTemplates(),
      };
    }
  }

  // Adaptive follow-ups (placeholder; wire to Gemini later)
  static async proposeFollowUps(blueprint: ProjectBlueprint): Promise<BlueprintRefinement> {
    const schema = `Return ONLY JSON: { "questions": {"id": string, "question": string, "hint"?: string, "field": string, "type": "text"|"multi"|"bool", "options"?: string[] }[] }`;
    const prompt = `Given this current project blueprint, propose 3-6 clarifying follow-up questions to fill critical gaps before we create the project and files. ${schema}\n\nBlueprint JSON:\n${JSON.stringify(blueprint).slice(0, 6000)}`;
    try {
      const text = await GeminiClient.generateJson(prompt, 1000);
      const cleaned = text.replace(/```json\s*|```/g, '').trim();
      return JSON.parse(cleaned) as BlueprintRefinement;
    } catch {
      return {
        questions: [
          { id: 'stakeholders', question: 'Who are the primary stakeholders?', field: 'project.stakeholders', type: 'multi' },
          { id: 'constraints', question: 'Any hard constraints or compliance needs?', field: 'project.constraints', type: 'multi' },
        ],
      };
    }
  }

  static defaultTemplates(): KnowledgeTemplate[] {
    return [
      {
        slug: 'project-charter',
        title: 'Project Charter',
        category: 'charter',
        description: 'Purpose, scope, success metrics, stakeholders.',
        frontmatter: { owner: 'product', status: 'draft' },
        sections: [
          { heading: 'Purpose', guidance: 'Why are we doing this?' },
          { heading: 'Scope', guidance: 'In scope / out of scope' },
          { heading: 'Success Metrics', guidance: 'KPIs and targets' },
          { heading: 'Stakeholders', guidance: 'Roles and responsibilities' },
        ],
      },
      {
        slug: 'architecture-overview',
        title: 'Architecture Overview',
        category: 'architecture',
        description: 'System context and high-level design decisions.',
        frontmatter: { owner: 'engineering', status: 'draft' },
        sections: [
          { heading: 'Context', guidance: 'System boundaries and integrations' },
          { heading: 'Components', guidance: 'Core services and responsibilities' },
          { heading: 'Data & Storage', guidance: 'Schemas and persistence' },
          { heading: 'Risks', guidance: 'Key risks and mitigations' },
        ],
      },
      {
        slug: 'decision-record',
        title: 'Architecture Decision Record',
        category: 'decision',
        description: 'Document important decisions with context and outcome.',
        frontmatter: { owner: 'engineering', status: 'draft' },
        sections: [
          { heading: 'Context', guidance: 'Background and problem statement' },
          { heading: 'Options', guidance: 'Alternatives considered' },
          { heading: 'Decision', guidance: 'Chosen approach and rationale' },
          { heading: 'Consequences', guidance: 'Pros, cons, follow-ups' },
        ],
      },
      {
        slug: 'research-log',
        title: 'Research Log',
        category: 'research',
        description: 'Notes, links, findings, and open questions.',
        frontmatter: { owner: 'research', status: 'living' },
        sections: [
          { heading: 'Findings', guidance: 'Summarize what we learned' },
          { heading: 'References', guidance: 'Links and sources' },
          { heading: 'Open Questions', guidance: 'What remains unclear' },
        ],
      },
    ];
  }

  static templateToMarkdown(t: KnowledgeTemplate): string {
    const fm = Object.entries(t.frontmatter)
      .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
      .join('\n');
    const sections = t.sections.map(s => `\n## ${s.heading}\n${s.guidance}\n`).join('');
    return `---\n${fm}\n---\n\n# ${t.title}\n\n${t.description}\n${sections}`;
  }

  static async bootstrapProject(prompt: string, ownerUserId: string): Promise<BootstrapResult> {
    const blueprint = await this.proposeBlueprint(prompt);

    // 1) Create project row
    const { data: project, error: projErr } = await supabase
      .from('projects')
      .insert({ name: blueprint.project.name, description: blueprint.project.missionStatement, owner_id: ownerUserId })
      .select()
      .single();
    if (projErr || !project) throw projErr || new Error('Failed to create project');

    // 2) Seed knowledge files from templates
    const fileIds: string[] = [];
    for (const tpl of blueprint.knowledgeTemplates) {
      const content = this.templateToMarkdown(tpl);
      const { data: file, error: fileErr } = await supabase
        .from('knowledge_files')
        .insert({
          project_id: project.id,
          title: tpl.title,
          content,
          file_type: 'text/markdown',
          processing_status: 'completed',
          tags: [tpl.category],
          summary: tpl.description,
        })
        .select()
        .single();
      if (fileErr || !file) throw fileErr || new Error('Failed to create knowledge file');
      fileIds.push(file.id);

      // Generate embeddings (full + small)
      const full = (await EmbeddingService.generateEmbedding(content, { dimensions: 3072 })).embedding;
      await supabase.from('knowledge_files').update({ embedding: full, embedding_small: full.slice(0, 1024), embedding_dimensions: full.length, embedding_model: 'gemini-embedding-001' }).eq('id', file.id);
    }

    return { createdProjectId: project.id, createdFileIds: fileIds };
  }

  /**
   * Create project from completed bootstrap session
   */
  static async bootstrapProjectFromSession(sessionId: string, userId: string): Promise<BootstrapResult> {
    // 1. Load session data
    const session = await BootstrapSessionService.getSession(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    if (!session.project_name || !session.mission_statement) {
      throw new Error('Session data incomplete');
    }

    // 2. Create project
    const { data: project, error: projErr } = await supabase
      .from('projects')
      .insert({
        name: session.project_name,
        description: session.project_description || '',
        owner_id: userId
      })
      .select()
      .single();

    if (projErr || !project) {
      throw projErr || new Error('Failed to create project');
    }

    console.log(`Successfully created project: ${project.id}`);

    // 3. Create project settings
    const { error: settingsErr } = await supabase
      .from('project_settings')
      .insert({
        project_id: project.id,
        mission_statement: session.mission_statement,
        high_level_goals: session.high_level_goals || []
      });

    if (settingsErr) {
      console.error('Error creating project settings:', settingsErr);
      // Continue without failing
    }

    // 4. Create project member (owner)
    const { error: memberErr } = await supabase
      .from('project_members')
      .insert({
        project_id: project.id,
        user_id: userId,
        role: 'owner',
        status: 'active'
      });

    if (memberErr) {
      console.error('Error creating project member:', memberErr);
      // Continue without failing
    }

    // 5. Create knowledge files from bootstrap session
    const fileIds: string[] = [];
    if (session.knowledge_files_data && session.knowledge_files_data.length > 0) {
      console.log(`Creating ${session.knowledge_files_data.length} knowledge files...`);

      for (const fileData of session.knowledge_files_data) {
        try {
          // Create knowledge file
          const { data: file, error: fileErr } = await supabase
            .from('knowledge_files')
            .insert({
              project_id: project.id,
              title: fileData.title,
              content: fileData.currentContent || '',
              file_type: 'text/markdown',
              processing_status: 'pending',
              tags: [fileData.category],
              summary: fileData.description
            })
            .select()
            .single();

          if (fileErr || !file) {
            console.error(`Error creating file ${fileData.title}:`, fileErr);
            continue;
          }

          fileIds.push(file.id);
          console.log(`✅ Created knowledge file: ${fileData.title} (${file.id})`);

          // Generate embeddings for the file
          try {
            const embedding = await EmbeddingService.generateEmbedding(fileData.currentContent || '');
            const full = embedding.embedding;
            const small = full.slice(0, 1024);

            await supabase.from('knowledge_files').update({
              embedding: `[${full.join(',')}]`,
              embedding_small: `[${small.join(',')}]`,
              embedding_dimensions: full.length,
              embedding_model: 'gemini-embedding-001'
            }).eq('id', file.id);
          } catch (embedErr) {
            console.error(`Error generating embedding for ${fileData.title}:`, embedErr);
          }

          // Call generate-chunks-stream Edge Function to generate chunks
          try {
            console.log(`Starting chunk generation for ${fileData.title}...`);
            const { data: processResult, error: processErr } = await supabase.functions.invoke('generate-chunks-stream', {
              body: {
                knowledgeFileId: file.id,
                forceRegenerate: true
              }
            });

            if (processErr) {
              console.error(`Error processing file ${fileData.title}:`, processErr);
              throw new Error(`Failed to trigger chunk generation: ${processErr.message}`);
            } else {
              console.log(`✅ Triggered chunk generation for: ${fileData.title}`);
            }
          } catch (processErr) {
            console.error(`Error calling generate-chunks-stream for ${fileData.title}:`, processErr);
            throw processErr;
          }

        } catch (err) {
          console.error(`Error processing file ${fileData.title}:`, err);
        }
      }
    }

    // 6. Create custom AI agents from bootstrap session
    const agentErrors: string[] = [];
    if (session.ai_agents_data && session.ai_agents_data.length > 0) {
      try {
        // Only create custom agents from the bootstrap session
        for (const agentData of session.ai_agents_data) {
          const { error: agentErr } = await supabase
            .from('ai_specialists')
            .insert({
              project_id: project.id,
              name: agentData.name,
              description: agentData.description,
              provider: 'gemini', // Default provider for bootstrap agents
              model: 'gemini-2.5-pro', // Default model for bootstrap agents
              system_prompt: agentData.system_prompt,
              capabilities: agentData.capabilities,
              avatar_url: null, // No avatar for bootstrap agents
              is_active: true,
              is_default: false,
              created_by: userId
            });

          if (agentErr) {
            agentErrors.push(`Failed to create agent "${agentData.name}": ${agentErr.message}`);
          }
        }
      } catch (agentErr) {
        agentErrors.push(`Error creating AI agents: ${agentErr}`);
      }
    }

    // If there were critical errors, throw to prevent project creation
    if (agentErrors.length > 0) {
      console.error('AI Agent creation errors:', agentErrors);
      throw new Error(`Failed to create AI agents: ${agentErrors.join(', ')}`);
    }

    console.log(`Successfully created project with ${fileIds.length} knowledge files and ${session.ai_agents_data?.length || 0} custom AI agents`);

    return { createdProjectId: project.id, createdFileIds: fileIds };
  }
}



