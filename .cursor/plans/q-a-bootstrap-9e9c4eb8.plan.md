<!-- 9e9c4eb8-f844-47eb-b047-515ec56ee04c 2d639f32-e908-4bbe-8044-952dca139b66 -->
# Knowledge Graph Visualization & Enhancement Plan

## Executive Summary

Create a comprehensive knowledge graph system with:
1. Dedicated database tables for entities and relationships
2. Interactive graph visualization component
3. Entity-centric search and navigation
4. Graph-aware RAG context retrieval
5. Cross-file relationship mapping

**Current State**: Entity/relationship data stored in JSONB `metadata` field in `knowledge_chunks` and `knowledge_files` tables.

**Target State**: Dedicated normalized tables with proper indexing, graph visualization UI, and graph-based query capabilities.

---

## Part 1: Database Schema

### 1.1 New Tables

**Migration File**: `supabase/migrations/20250126_knowledge_graph_tables.sql`

```sql
-- =====================================================
-- KNOWLEDGE GRAPH TABLES
-- =====================================================

-- 1. Knowledge Entities Table
CREATE TABLE IF NOT EXISTS knowledge_entities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    normalized_name TEXT NOT NULL, -- lowercase, no spaces for matching
    entity_type TEXT NOT NULL CHECK (entity_type IN ('concept', 'person', 'technology', 'process', 'organization', 'tool', 'methodology')),
    description TEXT,
    context TEXT, -- Brief context where entity appears
    
    -- Metadata
    first_seen_in_file_id UUID REFERENCES knowledge_files(id) ON DELETE SET NULL,
    occurrence_count INTEGER DEFAULT 1,
    importance_score FLOAT DEFAULT 0.5, -- 0-1 score based on frequency and connections
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Unique constraint per project
    UNIQUE(project_id, normalized_name)
);

-- 2. Knowledge Relationships Table
CREATE TABLE IF NOT EXISTS knowledge_relationships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    
    -- Entity references
    from_entity_id UUID NOT NULL REFERENCES knowledge_entities(id) ON DELETE CASCADE,
    to_entity_id UUID NOT NULL REFERENCES knowledge_entities(id) ON DELETE CASCADE,
    
    -- Relationship metadata
    relationship_type TEXT NOT NULL CHECK (relationship_type IN (
        'depends_on', 'relates_to', 'part_of', 'implements', 'uses', 
        'extends', 'contains', 'requires', 'produces', 'influences'
    )),
    strength FLOAT DEFAULT 0.5, -- 0-1 score indicating relationship strength
    context TEXT, -- Context where relationship was identified
    
    -- Source tracking
    source_chunk_id UUID REFERENCES knowledge_chunks(id) ON DELETE SET NULL,
    source_file_id UUID REFERENCES knowledge_files(id) ON DELETE SET NULL,
    
    -- Bidirectional flag
    is_bidirectional BOOLEAN DEFAULT false,
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Prevent duplicate relationships
    UNIQUE(from_entity_id, to_entity_id, relationship_type)
);

-- 3. Entity-Chunk Association Table (many-to-many)
CREATE TABLE IF NOT EXISTS entity_chunk_associations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id UUID NOT NULL REFERENCES knowledge_entities(id) ON DELETE CASCADE,
    chunk_id UUID NOT NULL REFERENCES knowledge_chunks(id) ON DELETE CASCADE,
    
    -- Metadata
    mention_count INTEGER DEFAULT 1, -- How many times entity appears in chunk
    relevance_score FLOAT DEFAULT 0.5, -- How relevant is entity to chunk
    is_primary_topic BOOLEAN DEFAULT false, -- Is this entity the main topic of chunk
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(entity_id, chunk_id)
);

-- 4. Entity-File Association Table (many-to-many)
CREATE TABLE IF NOT EXISTS entity_file_associations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id UUID NOT NULL REFERENCES knowledge_entities(id) ON DELETE CASCADE,
    file_id UUID NOT NULL REFERENCES knowledge_files(id) ON DELETE CASCADE,
    
    -- Metadata
    mention_count INTEGER DEFAULT 1,
    relevance_score FLOAT DEFAULT 0.5,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(entity_id, file_id)
);

-- =====================================================
-- INDEXES FOR PERFORMANCE
-- =====================================================

-- Entity indexes
CREATE INDEX idx_knowledge_entities_project ON knowledge_entities(project_id);
CREATE INDEX idx_knowledge_entities_type ON knowledge_entities(entity_type);
CREATE INDEX idx_knowledge_entities_normalized_name ON knowledge_entities(normalized_name);
CREATE INDEX idx_knowledge_entities_importance ON knowledge_entities(importance_score DESC);

-- Relationship indexes
CREATE INDEX idx_knowledge_relationships_project ON knowledge_relationships(project_id);
CREATE INDEX idx_knowledge_relationships_from ON knowledge_relationships(from_entity_id);
CREATE INDEX idx_knowledge_relationships_to ON knowledge_relationships(to_entity_id);
CREATE INDEX idx_knowledge_relationships_type ON knowledge_relationships(relationship_type);
CREATE INDEX idx_knowledge_relationships_strength ON knowledge_relationships(strength DESC);

-- Association indexes
CREATE INDEX idx_entity_chunk_entity ON entity_chunk_associations(entity_id);
CREATE INDEX idx_entity_chunk_chunk ON entity_chunk_associations(chunk_id);
CREATE INDEX idx_entity_chunk_primary ON entity_chunk_associations(is_primary_topic) WHERE is_primary_topic = true;

CREATE INDEX idx_entity_file_entity ON entity_file_associations(entity_id);
CREATE INDEX idx_entity_file_file ON entity_file_associations(file_id);

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

ALTER TABLE knowledge_entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE entity_chunk_associations ENABLE ROW LEVEL SECURITY;
ALTER TABLE entity_file_associations ENABLE ROW LEVEL SECURITY;

-- Entities policies
CREATE POLICY "Users can view entities for their projects" ON knowledge_entities
    FOR SELECT USING (
        project_id IN (
            SELECT p.id FROM projects p
            JOIN project_members pm ON p.id = pm.project_id
            WHERE pm.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert entities for their projects" ON knowledge_entities
    FOR INSERT WITH CHECK (
        project_id IN (
            SELECT p.id FROM projects p
            JOIN project_members pm ON p.id = pm.project_id
            WHERE pm.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update entities for their projects" ON knowledge_entities
    FOR UPDATE USING (
        project_id IN (
            SELECT p.id FROM projects p
            JOIN project_members pm ON p.id = pm.project_id
            WHERE pm.user_id = auth.uid()
        )
    );

-- Relationships policies
CREATE POLICY "Users can view relationships for their projects" ON knowledge_relationships
    FOR SELECT USING (
        project_id IN (
            SELECT p.id FROM projects p
            JOIN project_members pm ON p.id = pm.project_id
            WHERE pm.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert relationships for their projects" ON knowledge_relationships
    FOR INSERT WITH CHECK (
        project_id IN (
            SELECT p.id FROM projects p
            JOIN project_members pm ON p.id = pm.project_id
            WHERE pm.user_id = auth.uid()
        )
    );

-- Association policies (simplified - inherit from parent entities/chunks)
CREATE POLICY "Users can view entity-chunk associations" ON entity_chunk_associations
    FOR SELECT USING (true); -- Filtered by entity/chunk RLS

CREATE POLICY "Users can insert entity-chunk associations" ON entity_chunk_associations
    FOR INSERT WITH CHECK (true); -- Filtered by entity/chunk RLS

CREATE POLICY "Users can view entity-file associations" ON entity_file_associations
    FOR SELECT USING (true);

CREATE POLICY "Users can insert entity-file associations" ON entity_file_associations
    FOR INSERT WITH CHECK (true);

-- =====================================================
-- DATABASE FUNCTIONS FOR GRAPH QUERIES
-- =====================================================

-- Function: Get entity with all its relationships
CREATE OR REPLACE FUNCTION get_entity_graph(
    entity_id_param UUID,
    max_depth INTEGER DEFAULT 2
)
RETURNS TABLE (
    entity_id UUID,
    entity_name TEXT,
    entity_type TEXT,
    depth INTEGER,
    relationship_type TEXT,
    relationship_id UUID
) AS $$
WITH RECURSIVE entity_tree AS (
    -- Base case: starting entity
    SELECT 
        e.id as entity_id,
        e.name as entity_name,
        e.entity_type,
        0 as depth,
        NULL::TEXT as relationship_type,
        NULL::UUID as relationship_id
    FROM knowledge_entities e
    WHERE e.id = entity_id_param
    
    UNION ALL
    
    -- Recursive case: connected entities
    SELECT 
        e.id,
        e.name,
        e.entity_type,
        et.depth + 1,
        r.relationship_type,
        r.id
    FROM entity_tree et
    JOIN knowledge_relationships r ON (
        r.from_entity_id = et.entity_id OR 
        r.to_entity_id = et.entity_id
    )
    JOIN knowledge_entities e ON (
        CASE 
            WHEN r.from_entity_id = et.entity_id THEN e.id = r.to_entity_id
            ELSE e.id = r.from_entity_id
        END
    )
    WHERE et.depth < max_depth
    AND e.id != et.entity_id -- Prevent cycles
)
SELECT DISTINCT * FROM entity_tree;
$$ LANGUAGE SQL;

-- Function: Find entities by name pattern
CREATE OR REPLACE FUNCTION search_entities(
    project_id_param UUID,
    search_term TEXT,
    entity_types TEXT[] DEFAULT NULL,
    limit_count INTEGER DEFAULT 20
)
RETURNS TABLE (
    id UUID,
    name TEXT,
    entity_type TEXT,
    description TEXT,
    occurrence_count INTEGER,
    importance_score FLOAT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        e.id,
        e.name,
        e.entity_type,
        e.description,
        e.occurrence_count,
        e.importance_score
    FROM knowledge_entities e
    WHERE e.project_id = project_id_param
    AND (
        e.name ILIKE '%' || search_term || '%' OR
        e.normalized_name ILIKE '%' || LOWER(search_term) || '%' OR
        e.description ILIKE '%' || search_term || '%'
    )
    AND (entity_types IS NULL OR e.entity_type = ANY(entity_types))
    ORDER BY e.importance_score DESC, e.occurrence_count DESC
    LIMIT limit_count;
END;
$$ LANGUAGE plpgsql;

-- Function: Get chunks containing specific entity
CREATE OR REPLACE FUNCTION get_chunks_by_entity(
    entity_id_param UUID,
    limit_count INTEGER DEFAULT 10
)
RETURNS TABLE (
    chunk_id UUID,
    chunk_content TEXT,
    chunk_metadata JSONB,
    file_id UUID,
    file_title TEXT,
    relevance_score FLOAT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        kc.id,
        kc.content,
        kc.metadata,
        kf.id,
        kf.title,
        eca.relevance_score
    FROM entity_chunk_associations eca
    JOIN knowledge_chunks kc ON eca.chunk_id = kc.id
    JOIN knowledge_files kf ON kc.knowledge_file_id = kf.id
    WHERE eca.entity_id = entity_id_param
    ORDER BY eca.relevance_score DESC, eca.is_primary_topic DESC
    LIMIT limit_count;
END;
$$ LANGUAGE plpgsql;

-- Function: Get most connected entities (graph hubs)
CREATE OR REPLACE FUNCTION get_hub_entities(
    project_id_param UUID,
    limit_count INTEGER DEFAULT 10
)
RETURNS TABLE (
    entity_id UUID,
    entity_name TEXT,
    entity_type TEXT,
    connection_count BIGINT,
    importance_score FLOAT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        e.id,
        e.name,
        e.entity_type,
        COUNT(DISTINCT r.id) as connection_count,
        e.importance_score
    FROM knowledge_entities e
    LEFT JOIN knowledge_relationships r ON (
        r.from_entity_id = e.id OR r.to_entity_id = e.id
    )
    WHERE e.project_id = project_id_param
    GROUP BY e.id, e.name, e.entity_type, e.importance_score
    ORDER BY connection_count DESC, e.importance_score DESC
    LIMIT limit_count;
END;
$$ LANGUAGE plpgsql;

-- Function: Find shortest path between two entities
CREATE OR REPLACE FUNCTION find_entity_path(
    from_entity_id UUID,
    to_entity_id UUID,
    max_depth INTEGER DEFAULT 5
)
RETURNS TABLE (
    path_entities UUID[],
    path_relationships UUID[],
    path_length INTEGER
) AS $$
WITH RECURSIVE paths AS (
    -- Base case
    SELECT 
        ARRAY[from_entity_id] as entities,
        ARRAY[]::UUID[] as relationships,
        0 as length,
        from_entity_id as current_entity
    
    UNION ALL
    
    -- Recursive case
    SELECT 
        p.entities || r.to_entity_id,
        p.relationships || r.id,
        p.length + 1,
        r.to_entity_id
    FROM paths p
    JOIN knowledge_relationships r ON r.from_entity_id = p.current_entity
    WHERE p.length < max_depth
    AND NOT (r.to_entity_id = ANY(p.entities)) -- Prevent cycles
    AND p.current_entity != to_entity_id
)
SELECT 
    entities as path_entities,
    relationships as path_relationships,
    length as path_length
FROM paths
WHERE current_entity = to_entity_id
ORDER BY length ASC
LIMIT 1;
$$ LANGUAGE SQL;
```

---

## Part 2: Service Layer Updates

### 2.1 Enhanced KnowledgeGraphService

**File**: `src/services/KnowledgeGraphService.ts`

```typescript
import { supabase } from './supabase';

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
    
    return data || [];
  }
  
  /**
   * Get entity with relationships
   */
  static async getEntityWithRelationships(
    entityId: string,
    maxDepth: number = 2
  ): Promise<GraphData> {
    const { data } = await supabase.rpc('get_entity_graph', {
      entity_id_param: entityId,
      max_depth: maxDepth
    });
    
    // Convert to graph format
    // ... implementation
    
    return { nodes: [], edges: [], stats: { totalEntities: 0, totalRelationships: 0, entityTypes: {}, relationshipTypes: {} } };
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
    const { data } = await supabase.rpc('find_entity_path', {
      from_entity_id: fromEntityId,
      to_entity_id: toEntityId,
      max_depth: 5
    });
    
    if (!data || data.length === 0) return null;
    
    // Fetch full entity and relationship data
    // ... implementation
    
    return null;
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
```

---

## Part 3: Visualization Component

### 3.1 Knowledge Graph Viewer

**New File**: `src/components/knowledge/KnowledgeGraphViewer.tsx`

```typescript
import React, { useEffect, useRef, useState } from 'react';
import { Network } from 'vis-network/standalone';
import { DataSet } from 'vis-data';
import { KnowledgeGraphService, type GraphData, type GraphNode, type GraphEdge } from '../../services/KnowledgeGraphService';

interface KnowledgeGraphViewerProps {
  projectId: string;
  onEntityClick?: (entityId: string) => void;
  onRelationshipClick?: (relationshipId: string) => void;
  height?: string;
}

export const KnowledgeGraphViewer: React.FC<KnowledgeGraphViewerProps> = ({
  projectId,
  onEntityClick,
  onRelationshipClick,
  height = '600px'
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const networkRef = useRef<Network | null>(null);
  const [graphData, setGraphData] = useState<GraphData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedEntity, setSelectedEntity] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string | null>(null);
  
  useEffect(() => {
    loadGraph();
  }, [projectId]);
  
  const loadGraph = async () => {
    setIsLoading(true);
    try {
      const data = await KnowledgeGraphService.getProjectGraph(projectId);
      setGraphData(data);
      renderGraph(data);
    } catch (error) {
      console.error('Error loading graph:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  const renderGraph = (data: GraphData) => {
    if (!containerRef.current) return;
    
    const nodes = new DataSet(data.nodes);
    const edges = new DataSet(data.edges);
    
    const options = {
      nodes: {
        shape: 'dot',
        scaling: {
          min: 10,
          max: 50
        },
        font: {
          size: 14,
          color: '#333'
        },
        borderWidth: 2,
        borderWidthSelected: 4
      },
      edges: {
        width: 1,
        color: { color: '#848484', highlight: '#3B82F6' },
        arrows: {
          to: { enabled: true, scaleFactor: 0.5 }
        },
        smooth: {
          type: 'continuous',
          roundness: 0.5
        },
        font: {
          size: 11,
          color: '#666',
          strokeWidth: 0
        }
      },
      physics: {
        enabled: true,
        barnesHut: {
          gravitationalConstant: -8000,
          centralGravity: 0.3,
          springLength: 150,
          springConstant: 0.04,
          damping: 0.09,
          avoidOverlap: 0.1
        },
        stabilization: {
          iterations: 200,
          updateInterval: 25
        }
      },
      interaction: {
        hover: true,
        tooltipDelay: 200,
        zoomView: true,
        dragView: true
      }
    };
    
    networkRef.current = new Network(containerRef.current, { nodes, edges }, options);
    
    // Event listeners
    networkRef.current.on('click', (params) => {
      if (params.nodes.length > 0) {
        const nodeId = params.nodes[0];
        setSelectedEntity(nodeId);
        onEntityClick?.(nodeId);
      } else if (params.edges

### To-dos

- [ ] Add ChunkData interface and update AIAgentConfig with capabilities field in qna-bootstrap.ts
- [ ] Create and apply migration to add usage_guidelines column to ai_specialists table
- [ ] Add createProjectFromBlueprint() and createKnowledgeFile() methods to QnABootstrapService
- [ ] Create FileContentGenerationService for streaming markdown content generation
- [ ] Create AISpecialistGenerationService for generating system prompts and usage guidelines
- [ ] Complete BlueprintReviewScreen implementation with project creation and navigation
- [ ] Create FileGenerationScreen component for streaming file content generation
- [ ] Create ChunkReviewBootstrapScreen wrapper that uses existing ChunkReviewWizardV2Stream
- [ ] Create AISpecialistSetupScreen for generating and saving AI specialists
- [ ] Update App.tsx routes to use actual components instead of placeholders
- [ ] Verify QnAConversationModal navigation to blueprint review works correctly