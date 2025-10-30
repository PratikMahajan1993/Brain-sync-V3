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
CREATE INDEX IF NOT EXISTS idx_knowledge_entities_project ON knowledge_entities(project_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_entities_type ON knowledge_entities(entity_type);
CREATE INDEX IF NOT EXISTS idx_knowledge_entities_normalized_name ON knowledge_entities(normalized_name);
CREATE INDEX IF NOT EXISTS idx_knowledge_entities_importance ON knowledge_entities(importance_score DESC);

-- Relationship indexes
CREATE INDEX IF NOT EXISTS idx_knowledge_relationships_project ON knowledge_relationships(project_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_relationships_from ON knowledge_relationships(from_entity_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_relationships_to ON knowledge_relationships(to_entity_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_relationships_type ON knowledge_relationships(relationship_type);
CREATE INDEX IF NOT EXISTS idx_knowledge_relationships_strength ON knowledge_relationships(strength DESC);

-- Association indexes
CREATE INDEX IF NOT EXISTS idx_entity_chunk_entity ON entity_chunk_associations(entity_id);
CREATE INDEX IF NOT EXISTS idx_entity_chunk_chunk ON entity_chunk_associations(chunk_id);
CREATE INDEX IF NOT EXISTS idx_entity_chunk_primary ON entity_chunk_associations(is_primary_topic) WHERE is_primary_topic = true;

CREATE INDEX IF NOT EXISTS idx_entity_file_entity ON entity_file_associations(entity_id);
CREATE INDEX IF NOT EXISTS idx_entity_file_file ON entity_file_associations(file_id);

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


