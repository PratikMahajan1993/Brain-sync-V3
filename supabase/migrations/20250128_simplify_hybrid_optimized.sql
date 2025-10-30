-- Simplify search_knowledge_hybrid_optimized to accept only query_embedding_small
-- This is consistent with the function already deployed in the database

-- Drop existing function
DROP FUNCTION IF EXISTS search_knowledge_hybrid_optimized(
    TEXT, VECTOR(1024), UUID, FLOAT, FLOAT, FLOAT, FLOAT, INTEGER, INTEGER
);

-- Recreate with simplified signature (accepts only query_embedding_small)
CREATE OR REPLACE FUNCTION search_knowledge_hybrid_optimized(
    query_text TEXT,
    query_embedding_small VECTOR(1024),
    project_id_param UUID,
    semantic_weight FLOAT DEFAULT 0.6,
    keyword_weight FLOAT DEFAULT 0.3,
    recency_weight FLOAT DEFAULT 0.1,
    similarity_threshold FLOAT DEFAULT 0.3,
    ann_k INTEGER DEFAULT 50,
    final_k INTEGER DEFAULT 10
)
RETURNS TABLE (
    chunk_id UUID,
    file_id UUID,
    title TEXT,
    content TEXT,
    combined_score FLOAT,
    semantic_score FLOAT,
    keyword_score FLOAT,
    recency_score FLOAT,
    rank INTEGER
) AS $$
DECLARE
    recency_decay_factor FLOAT := 0.01;
    max_age_days INT := 365;
BEGIN
    RETURN QUERY
    WITH semantic_search AS (
        SELECT
            kc.id AS chunk_id,
            kc.knowledge_file_id AS file_id,
            kf.title AS title,
            kc.content AS content,
            (1 - (kc.embedding_small <=> query_embedding_small)) AS score
        FROM
            public.knowledge_chunks kc
        JOIN
            public.knowledge_files kf ON kc.knowledge_file_id = kf.id
        WHERE
            kf.project_id = project_id_param
            AND (1 - (kc.embedding_small <=> query_embedding_small)) >= similarity_threshold
        ORDER BY
            kc.embedding_small <=> query_embedding_small
        LIMIT ann_k
    ),
    keyword_search AS (
        SELECT
            kc.id AS chunk_id,
            kc.knowledge_file_id AS file_id,
            kf.title AS title,
            kc.content AS content,
            ts_rank_cd(kc.content_tsvector, websearch_to_tsquery('english', query_text))::FLOAT AS score
        FROM
            public.knowledge_chunks kc
        JOIN
            public.knowledge_files kf ON kc.knowledge_file_id = kf.id
        WHERE
            kf.project_id = project_id_param
            AND kc.content_tsvector @@ websearch_to_tsquery('english', query_text)
        ORDER BY
            ts_rank_cd(kc.content_tsvector, websearch_to_tsquery('english', query_text)) DESC
        LIMIT ann_k
    ),
    combined_results AS (
        SELECT
            COALESCE(ss.chunk_id, ks.chunk_id) AS chunk_id,
            COALESCE(ss.file_id, ks.file_id) AS file_id,
            COALESCE(ss.title, ks.title) AS title,
            COALESCE(ss.content, ks.content) AS content,
            MAX(ss.score) AS semantic_score,
            MAX(ks.score) AS keyword_score
        FROM
            semantic_search ss
        FULL OUTER JOIN
            keyword_search ks ON ss.chunk_id = ks.chunk_id
        GROUP BY
            COALESCE(ss.chunk_id, ks.chunk_id),
            COALESCE(ss.file_id, ks.file_id),
            COALESCE(ss.title, ks.title),
            COALESCE(ss.content, ks.content)
    ),
    final_scores AS (
        SELECT
            cr.chunk_id,
            cr.file_id,
            cr.title,
            cr.content,
            COALESCE(cr.semantic_score, 0.0) AS semantic_score,
            COALESCE(cr.keyword_score, 0.0) AS keyword_score,
            CASE
                WHEN (EXTRACT(EPOCH FROM (NOW() - kf.updated_at)) / (60 * 60 * 24)) > max_age_days THEN 0.0
                ELSE EXP(-recency_decay_factor * (EXTRACT(EPOCH FROM (NOW() - kf.updated_at)) / (60 * 60 * 24)))
            END AS recency_score
        FROM
            combined_results cr
        JOIN
            public.knowledge_files kf ON cr.file_id = kf.id
    )
    SELECT
        fs.chunk_id,
        fs.file_id,
        fs.title,
        fs.content,
        (fs.semantic_score * semantic_weight) +
        (fs.keyword_score * keyword_weight) +
        (fs.recency_score * recency_weight) AS combined_score,
        fs.semantic_score,
        fs.keyword_score,
        fs.recency_score,
        ROW_NUMBER() OVER (ORDER BY (fs.semantic_score * semantic_weight) + (fs.keyword_score * keyword_weight) + (fs.recency_score * recency_weight) DESC)::INTEGER AS rank
    FROM
        final_scores fs
    ORDER BY
        combined_score DESC
    LIMIT final_k;
END;
$$ LANGUAGE plpgsql;

