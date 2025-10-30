import { supabase } from '../lib/supabase';

export interface Entity {
  id: string;
  project_id: string;
  name: string;
  normalized_name: string;
  entity_type: 'concept' | 'person' | 'technology' | 'process' | 'organization' | 'tool' | 'methodology';
  description?: string;
  context?: string;
  occurrence_count: number;
  importance_score: number;
  created_at: string;
  updated_at: string;
}

export interface Relationship {
  id: string;
  project_id: string;
  from_entity_id: string;
  to_entity_id: string;
  relationship_type: 'depends_on' | 'relates_to' | 'part_of' | 'implements' | 'uses' | 'extends' | 'contains' | 'requires' | 'produces' | 'influences';
  strength: number;
  context?: string;
  source_chunk_id?: string;
  source_file_id?: string;
  is_bidirectional: boolean;
  created_at: string;
}

export interface GraphNode {
  id: string;
  label: string;
  type: string;
  size: number; // Based on importance/connections
  color: string; // Based on type
  metadata: {
    occurrence_count: number;
    importance_score: number;
    description?: string;
  };
}

export interface GraphEdge {
  id: string;
  from: string;
  to: string;
  label: string;
  type: string;
  strength: number;
  arrows: 'to' | 'from' | 'both';
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
  stats: {
    totalEntities: number;
    totalRelationships: number;
    entityTypes: Record<string, number>;
    relationshipTypes: Record<string, number>;
  };
}

export class KnowledgeGraphService {

  /**
   * Build and save knowledge graph from chunks
   */
  static async buildGraphFromChunks(
    projectId: string,
    fileId: string,
    chunks: Array<{
      id: string;
      content: string;
      metadata: {
        entities?: string[];
        relationships?: Array<{
          from: string;
          to: string;
          type: string;
        }>;
      };
    }>
  ): Promise<{ entities: Entity[]; relationships: Relationship[] }> {

    const createdEntities: Entity[] = [];
    const createdRelationships: Relationship[] = [];

    // Extract unique entities from all chunks
    const entityMap = new Map<string, {
      name: string;
      type: string;
      chunks: string[];
      context: string;
    }>();

    for (const chunk of chunks) {
      const chunkEntities = chunk.metadata.entities || [];

      for (const entityName of chunkEntities) {
        const normalizedName = entityName.toLowerCase().replace(/\s+/g, '-');

        if (!entityMap.has(normalizedName)) {
          entityMap.set(normalizedName, {
            name: entityName,
            type: this.inferEntityType(entityName, chunk.content),
            chunks: [chunk.id],
            context: this.extractEntityContext(entityName, chunk.content)
          });
        } else {
          entityMap.get(normalizedName)!.chunks.push(chunk.id);
        }
      }
    }

    // Create entities in database
    for (const [normalizedName, entityData] of entityMap.entries()) {
      const { data: entity, error } = await supabase
        .from('knowledge_entities')
        .upsert({
          project_id: projectId,
          name: entityData.name,
          normalized_name: normalizedName,
          entity_type: entityData.type,
          context: entityData.context,
          first_seen_in_file_id: fileId,
          occurrence_count: entityData.chunks.length,
          importance_score: this.calculateImportanceScore(entityData.chunks.length)
        }, {
          onConflict: 'project_id,normalized_name',
          ignoreDuplicates: false
        })
        .select()
        .single();

      if (!error && entity) {
        createdEntities.push(entity);

        // Create entity-chunk associations
        for (const chunkId of entityData.chunks) {
          await supabase
            .from('entity_chunk_associations')
            .upsert({
              entity_id: entity.id,
              chunk_id: chunkId,
              mention_count: 1,
              relevance_score: 0.8
            }, {
              onConflict: 'entity_id,chunk_id'
            });
        }

        // Create entity-file association
        await supabase
          .from('entity_file_associations')
          .upsert({
            entity_id: entity.id,
            file_id: fileId,
            mention_count: entityData.chunks.length,
            relevance_score: this.calculateImportanceScore(entityData.chunks.length)
          }, {
            onConflict: 'entity_id,file_id'
          });
      }
    }

    // Create relationships
    const entityIdMap = new Map(createdEntities.map(e => [e.normalized_name, e.id]));

    for (const chunk of chunks) {
      const chunkRelationships = chunk.metadata.relationships || [];

      for (const rel of chunkRelationships) {
        const fromId = entityIdMap.get(rel.from.toLowerCase().replace(/\s+/g, '-'));
        const toId = entityIdMap.get(rel.to.toLowerCase().replace(/\s+/g, '-'));

        if (fromId && toId) {
          const { data: relationship, error } = await supabase
            .from('knowledge_relationships')
            .upsert({
              project_id: projectId,
              from_entity_id: fromId,
              to_entity_id: toId,
              relationship_type: rel.type,
              strength: 0.7,
              source_chunk_id: chunk.id,
              source_file_id: fileId,
              is_bidirectional: rel.type === 'relates_to'
            }, {
              onConflict: 'from_entity_id,to_entity_id,relationship_type'
            })
            .select()
            .single();

          if (!error && relationship) {
            createdRelationships.push(relationship);
          }
        }
      }
    }

    return { entities: createdEntities, relationships: createdRelationships };
  }

  /**
   * Get full graph data for visualization
   */
  static async getProjectGraph(projectId: string): Promise<GraphData> {
    // Get all entities
    const { data: entities } = await supabase
      .from('knowledge_entities')
      .select('*')
      .eq('project_id', projectId);

    // Get all relationships
    const { data: relationships } = await supabase
      .from('knowledge_relationships')
      .select('*')
      .eq('project_id', projectId);

    if (!entities || !relationships) {
      return {
        nodes: [],
        edges: [],
        stats: {
          totalEntities: 0,
          totalRelationships: 0,
          entityTypes: {},
          relationshipTypes: {}
        }
      };
    }

    // Convert to graph format
    const nodes: GraphNode[] = entities.map(e => ({
      id: e.id,
      label: e.name,
      type: e.entity_type,
      size: 10 + (e.importance_score * 40), // Size based on importance
      color: this.getEntityColor(e.entity_type),
      metadata: {
        occurrence_count: e.occurrence_count,
        importance_score: e.importance_score,
        description: e.description
      }
    }));

    const edges: GraphEdge[] = relationships.map(r => ({
      id: r.id,
      from: r.from_entity_id,
      to: r.to_entity_id,
      label: r.relationship_type.replace(/_/g, ' '),
      type: r.relationship_type,
      strength: r.strength,
      arrows: r.is_bidirectional ? 'both' : 'to'
    }));

    // Calculate stats
    const entityTypes: Record<string, number> = {};
    const relationshipTypes: Record<string, number> = {};

    entities.forEach(e => {
      entityTypes[e.entity_type] = (entityTypes[e.entity_type] || 0) + 1;
    });

    relationships.forEach(r => {
      relationshipTypes[r.relationship_type] = (relationshipTypes[r.relationship_type] || 0) + 1;
    });

    return {
      nodes,
      edges,
      stats: {
        totalEntities: entities.length,
        totalRelationships: relationships.length,
        entityTypes,
        relationshipTypes
      }
    };
  }

  /**
   * Search entities
   */
  static async searchEntities(
    projectId: string,
    searchTerm: string,
    entityTypes?: string[]
  ): Promise<Entity[]> {
    const { data, error } = await supabase.rpc('search_entities', {
      project_id_param: projectId,
      search_term: searchTerm,
      entity_types: entityTypes || null,
      limit_count: 20
    });

    if (error) {
      console.error('Error searching entities:', error);
      return [];
    }

    return data || [];
  }

  /**
   * Get entity with relationships
   */
  static async getEntityWithRelationships(
    entityId: string,
    maxDepth: number = 2
  ): Promise<GraphData> {
    const { data, error } = await supabase.rpc('get_entity_graph', {
      entity_id_param: entityId,
      max_depth: maxDepth
    });

    if (error || !data || data.length === 0) {
      return {
        nodes: [],
        edges: [],
        stats: {
          totalEntities: 0,
          totalRelationships: 0,
          entityTypes: {},
          relationshipTypes: {}
        }
      };
    }

    // Convert to graph format
    const nodes: GraphNode[] = data.map((row: any) => ({
      id: row.entity_id,
      label: row.entity_name,
      type: row.entity_type,
      size: 10 + (row.depth === 0 ? 40 : 20),
      color: this.getEntityColor(row.entity_type),
      metadata: {
        occurrence_count: 0,
        importance_score: 0.5,
        description: undefined
      }
    }));

    // Get relationships for edges
    const { data: relationships } = await supabase
      .from('knowledge_relationships')
      .select('*')
      .or(`from_entity_id.in.(${data.map((r: any) => r.entity_id).join(',')}),to_entity_id.in.(${data.map((r: any) => r.entity_id).join(',')})`);

    const edges: GraphEdge[] = (relationships || []).map(r => ({
      id: r.id,
      from: r.from_entity_id,
      to: r.to_entity_id,
      label: r.relationship_type.replace(/_/g, ' '),
      type: r.relationship_type,
      strength: r.strength,
      arrows: r.is_bidirectional ? 'both' : 'to'
    }));

    return {
      nodes,
      edges,
      stats: {
        totalEntities: nodes.length,
        totalRelationships: edges.length,
        entityTypes: {},
        relationshipTypes: {}
      }
    };
  }

  /**
   * Find path between entities
   */
  static async findPath(
    fromEntityId: string,
    toEntityId: string
  ): Promise<{
    entities: Entity[];
    relationships: Relationship[];
    pathLength: number;
  } | null> {
    const { data, error } = await supabase.rpc('find_entity_path', {
      from_entity_id: fromEntityId,
      to_entity_id: toEntityId,
      max_depth: 5
    });

    if (error || !data || data.length === 0) {
      return null;
    }

    const pathData = data[0];

    // Fetch full entity data
    const { data: entities } = await supabase
      .from('knowledge_entities')
      .select('*')
      .in('id', pathData.path_entities);

    // Fetch full relationship data
    const { data: relationships } = await supabase
      .from('knowledge_relationships')
      .select('*')
      .in('id', pathData.path_relationships);

    return {
      entities: entities || [],
      relationships: relationships || [],
      pathLength: pathData.path_length
    };
  }

  /**
   * Get chunks for an entity
   */
  static async getChunksByEntity(entityId: string, limit: number = 10) {
    const { data, error } = await supabase.rpc('get_chunks_by_entity', {
      entity_id_param: entityId,
      limit_count: limit
    });

    if (error) {
      console.error('Error getting chunks by entity:', error);
      return [];
    }

    return data || [];
  }

  /**
   * Get hub entities (most connected)
   */
  static async getHubEntities(projectId: string, limit: number = 10) {
    const { data, error } = await supabase.rpc('get_hub_entities', {
      project_id_param: projectId,
      limit_count: limit
    });

    if (error) {
      console.error('Error getting hub entities:', error);
      return [];
    }

    return data || [];
  }

  // Helper methods
  private static inferEntityType(name: string, context: string): Entity['entity_type'] {
    const lowerContext = context.toLowerCase();
    const lowerName = name.toLowerCase();

    if (lowerContext.match(/\b(algorithm|framework|library|api|database|tool)\b/)) return 'technology';
    if (lowerContext.match(/\b(process|workflow|procedure|method|approach)\b/)) return 'process';
    if (lowerContext.match(/\b(company|organization|team|department)\b/)) return 'organization';
    if (lowerName.match(/\b(mr|ms|dr|prof)\b/) || /^[A-Z][a-z]+ [A-Z][a-z]+$/.test(name)) return 'person';

    return 'concept';
  }

  private static extractEntityContext(name: string, content: string): string {
    const sentences = content.split(/[.!?]+/);
    const contextSentence = sentences.find(s => s.includes(name));
    return contextSentence?.trim().substring(0, 200) || '';
  }

  private static calculateImportanceScore(occurrenceCount: number): number {
    // Logarithmic scale: more occurrences = higher importance
    return Math.min(1.0, Math.log10(occurrenceCount + 1) / 2);
  }

  private static getEntityColor(type: string): string {
    const colors: Record<string, string> = {
      concept: '#3B82F6',      // Blue
      person: '#10B981',       // Green
      technology: '#8B5CF6',   // Purple
      process: '#F59E0B',      // Amber
      organization: '#EF4444', // Red
      tool: '#6366F1',         // Indigo
      methodology: '#EC4899'   // Pink
    };
    return colors[type] || '#6B7280'; // Gray default
  }
}


