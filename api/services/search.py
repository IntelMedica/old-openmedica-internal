from typing import Optional
import asyncio

from api.models.schemas import SearchResult, Document
from api.services.ollama import get_embedding
from api.db.postgres import get_postgres
from api.db.qdrant import get_qdrant


class SearchService:
    """Multi-database search service combining PostgreSQL, Qdrant, and SurrealDB."""

    def __init__(self):
        pass

    async def search(
        self,
        query: str,
        category: Optional[str] = None,
        tags: Optional[list[str]] = None,
        limit: int = 10,
    ) -> list[SearchResult]:
        """Execute unified search across all databases."""
        pg_results, qdrant_results = await asyncio.gather(
            self._search_postgres(query, category, tags, limit),
            self._search_qdrant(query, category, tags, limit),
        )

        combined = await self._combine_results(pg_results, qdrant_results)

        combined.sort(key=lambda x: x.score, reverse=True)
        return combined[:limit]

    async def _search_postgres(
        self,
        query: str,
        category: Optional[str],
        tags: Optional[list[str]],
        limit: int,
    ) -> list[SearchResult]:
        """Full-text search via PostgreSQL tsvector."""
        pool = get_postgres()

        sql = """
            SELECT id, title, content, category, tags, source, 
                   created_at, updated_at,
                   ts_rank(to_tsvector('english', title || ' ' || content), plainto_tsquery('english', $1)) as rank
            FROM documents
            WHERE to_tsvector('english', title || ' ' || content) @@ plainto_tsquery('english', $1)
        """
        params = [query]
        param_num = 2

        if category:
            sql += f" AND category = ${param_num}"
            params.append(category)
            param_num += 1

        if tags:
            sql += f" AND tags && ${param_num}"
            params.append(tags)
            param_num += 1

        sql += f" ORDER BY rank DESC LIMIT ${param_num}"
        params.append(limit)

        async with pool.acquire() as conn:
            rows = await conn.fetch(sql, *params)

        results = []
        for row in rows:
            score = min(float(row["rank"] or 0) * 2, 1.0)

            results.append(
                SearchResult(
                    document=Document(
                        id=str(row["id"]),
                        title=row["title"],
                        content=row["content"],
                        category=row["category"],
                        tags=row["tags"] or [],
                        source=row["source"],
                        created_at=row["created_at"],
                        updated_at=row["updated_at"],
                    ),
                    score=score,
                    source="postgres",
                )
            )

        return results

    async def _search_qdrant(
        self,
        query: str,
        category: Optional[str],
        tags: Optional[list[str]],
        limit: int,
    ) -> list[SearchResult]:
        """Semantic vector search via Qdrant."""
        embedding = await get_embedding(query)

        client = get_qdrant()

        must_filters = []
        if category:
            must_filters.append(
                {
                    "key": "category",
                    "match": {"value": category},
                }
            )
        if tags:
            must_filters.append(
                {
                    "key": "tags",
                    "match": {"any": tags},
                }
            )

        search_params = {"limit": limit}
        if must_filters:
            search_params["query_filter"] = {"must": must_filters}

        results = client.search(
            collection_name="documents",
            query_vector=embedding,
            **search_params,
        )

        search_results = []
        for result in results:
            payload = result.payload
            score = result.score

            pool = get_postgres()
            async with pool.acquire() as conn:
                row = await conn.fetchrow(
                    "SELECT * FROM documents WHERE id = $1",
                    result.id,
                )

            if row:
                search_results.append(
                    SearchResult(
                        document=Document(
                            id=str(row["id"]),
                            title=row["title"],
                            content=row["content"],
                            category=row["category"],
                            tags=row["tags"] or [],
                            source=row["source"],
                            created_at=row["created_at"],
                            updated_at=row["updated_at"],
                        ),
                        score=score,
                        source="qdrant",
                    )
                )

        return search_results

    async def _combine_results(
        self,
        pg_results: list[SearchResult],
        qdrant_results: list[SearchResult],
    ) -> list[SearchResult]:
        """Combine and deduplicate results from multiple sources."""
        seen_ids = set()
        combined = []

        all_results = sorted(
            pg_results + qdrant_results,
            key=lambda x: x.score,
            reverse=True,
        )

        for result in all_results:
            if result.document.id not in seen_ids:
                seen_ids.add(result.document.id)
                combined.append(result)

        return combined

    async def filter_by_category(
        self,
        category: str,
        limit: int = 10,
    ) -> list[Document]:
        """Filter documents by category."""
        pool = get_postgres()

        async with pool.acquire() as conn:
            rows = await conn.fetch(
                """
                SELECT * FROM documents 
                WHERE category = $1
                ORDER BY created_at DESC
                LIMIT $2
                """,
                category,
                limit,
            )

        return [
            Document(
                id=str(row["id"]),
                title=row["title"],
                content=row["content"],
                category=row["category"],
                tags=row["tags"] or [],
                source=row["source"],
                created_at=row["created_at"],
                updated_at=row["updated_at"],
            )
            for row in rows
        ]

    async def filter_by_tags(
        self,
        tags: list[str],
        limit: int = 10,
    ) -> list[Document]:
        """Filter documents by tags (any match)."""
        pool = get_postgres()

        async with pool.acquire() as conn:
            rows = await conn.fetch(
                """
                SELECT * FROM documents 
                WHERE tags && $1
                ORDER BY created_at DESC
                LIMIT $2
                """,
                tags,
                limit,
            )

        return [
            Document(
                id=str(row["id"]),
                title=row["title"],
                content=row["content"],
                category=row["category"],
                tags=row["tags"] or [],
                source=row["source"],
                created_at=row["created_at"],
                updated_at=row["updated_at"],
            )
            for row in rows
        ]
