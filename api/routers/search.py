from fastapi import APIRouter, Query
from typing import Optional

from api.models.schemas import (
    SearchQuery,
    SearchResponse,
    CategorySearchResponse,
    TagsSearchResponse,
)
from api.services.search import SearchService

router = APIRouter()


@router.post("/search", response_model=SearchResponse, tags=["search"])
async def search_documents(query: SearchQuery):
    """Unified search endpoint combining full-text and semantic search.

    Searches PostgreSQL (full-text via tsvector) and Qdrant (vector search),
    combines results, and returns deduplicated results sorted by relevance.
    """
    service = SearchService()

    results = await service.search(
        query=query.query,
        category=query.category,
        tags=query.tags,
        limit=query.limit,
    )

    return SearchResponse(
        results=results,
        total=len(results),
        query=query.query,
    )


@router.get("/search", response_model=SearchResponse, tags=["search"])
async def search_get(
    q: str = Query(..., description="Search query"),
    category: Optional[str] = Query(None, description="Filter by category"),
    tags: Optional[str] = Query(None, description="Comma-separated tags to filter"),
    limit: int = Query(10, ge=1, le=100),
):
    """GET version of search for simple queries."""
    parsed_tags = None
    if tags:
        parsed_tags = [t.strip() for t in tags.split(",")]

    service = SearchService()

    results = await service.search(
        query=q,
        category=category,
        tags=parsed_tags,
        limit=limit,
    )

    return SearchResponse(
        results=results,
        total=len(results),
        query=q,
    )


@router.get(
    "/categories/{category}", response_model=CategorySearchResponse, tags=["search"]
)
async def search_by_category(
    category: str,
    limit: int = Query(10, ge=1, le=100),
):
    """Search documents by category."""
    service = SearchService()

    documents = await service.filter_by_category(category, limit)

    return CategorySearchResponse(
        documents=documents,
        total=len(documents),
        category=category,
    )


@router.get("/tags", response_model=TagsSearchResponse, tags=["search"])
async def search_by_tags(
    tags: str = Query(..., description="Comma-separated tags"),
    limit: int = Query(10, ge=1, le=100),
):
    """Search documents by tags (any match)."""
    parsed_tags = [t.strip() for t in tags.split(",")]

    service = SearchService()

    documents = await service.filter_by_tags(parsed_tags, limit)

    return TagsSearchResponse(
        documents=documents,
        total=len(documents),
        tags=parsed_tags,
    )
