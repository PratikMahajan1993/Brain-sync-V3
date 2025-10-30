-- Create Advanced Hybrid Search Function
-- This function implements ANN search on small embeddings, reranking with full embeddings,
-- BM25 keyword search, and weighted scoring

CREATE OR REPLACE FUNCTION search_knowledge_hybrid_advanced(
    query_text TEXT,
    query_embedding_full VECTOR(3072),
    query_embedding_small VECTOR(1024),
    project_id_param UUID,
    semantic_weight FLOAT DEFAULT 0.6,
    keyword_weight FLOAT DEFAULT 0.3,
    recency_weight FLOAT DEFAULT 0.1,
    similarity_threshold FLOAT DEFAULT 0.3,
    ann_k INTEGER DEFAULT 50,
    final_k INTEGER DEFAULT 10,
    file_types TEXT[] DEFAULT NULL,
    tags_filter TEXT[] DEFAULT NULL
)
RETURNS TABLE (
    chunk_id UUID,
    file_id UUID,
    content TEXT,
    title TEXT,
    semantic_score FLOAT,
    keyword_score FLOAT,
    recency_score FLOAT,
    combined_score FLOAT,
    rank INTEGER
) AS $$
BEGIN
    RETURN QUERY
    WITH
    -- Step 1: ANN search on small embeddings (fast)
    ann_candidates AS (
        SELECT
            kc.id,
            kc.knowledge_file_id,
            kc.content,
            kf.title,
            1 - (kc.embedding_small <=> query_embedding_small) as ann_similarity,
            kc.created_at
        FROM knowledge_chunks kc
        JOIN knowledge_files kf ON kc.knowledge_file_id = kf.id
        WHERE kf.project_id = project_id_param
            AND (file_types IS NULL OR kf.file_type = ANY(file_types))
            AND (tags_filter IS NULL OR kf.tags && tags_filter)
        ORDER BY kc.embedding_small <=> query_embedding_small
        LIMIT ann_k
    ),
    -- Step 2: Rerank with full embeddings (accurate)
    reranked AS (
        SELECT
            ac.id,
            ac.knowledge_file_id,
            ac.content,
            ac.title,
            1 - (kc.embedding <=> query_embedding_full) as semantic_sim,
            ac.created_at
        FROM ann_candidates ac
        JOIN knowledge_chunks kc ON ac.id = kc.id
    ),
    -- Step 3: BM25 keyword search
    keyword_search AS (
        SELECT
            kc.id,
            ts_rank(kc.content_tsvector, websearch_to_tsquery('english', query_text)) as bm25_score
        FROM knowledge_chunks kc
        WHERE kc.content_tsvector @@ websearch_to_tsquery('english', query_text)
            AND kc.id IN (SELECT id FROM reranked)
    ),
    -- Step 4: Combine scores
    scored AS (
        SELECT
            r.id as chunk_id,
            r.knowledge_file_id as file_id,
            r.content,
            r.title,
            r.semantic_sim as semantic_score,
            COALESCE(k.bm25_score, 0.0) as keyword_score,
            -- Recency score: normalize to 0-1 based on last 90 days
            GREATEST(0, 1 - (EXTRACT(EPOCH FROM (NOW() - r.created_at)) / (90 * 86400))) as recency_score
        FROM reranked r
        LEFT JOIN keyword_search k ON r.id = k.id
        WHERE r.semantic_sim > similarity_threshold
    )
    SELECT
        s.chunk_id,
        s.file_id,
        s.content,
        s.title,
        s.semantic_score,
        s.keyword_score,
        s.recency_score,
        (s.semantic_score * semantic_weight +
         s.keyword_score * keyword_weight +
         s.recency_score * recency_weight) as combined_score,
        ROW_NUMBER() OVER (ORDER BY
            (s.semantic_score * semantic_weight +
             s.keyword_score * keyword_weight +
             s.recency_score * recency_weight) DESC
        )::INTEGER as rank
    FROM scored s
    ORDER BY combined_score DESC
    LIMIT final_k;
END;
$$ LANGUAGE plpgsql;
