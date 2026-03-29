from fastapi import APIRouter, HTTPException, Query
from typing import List, Optional

from api.models.schemas import (
    Document,
    DocumentCreate,
    DocumentUpdate,
    SearchQuery,
    SearchResponse,
)
from api.services.ingestion import IngestionService, parse_markdown_content

router = APIRouter()


@router.post("/documents", response_model=Document, tags=["documents"])
async def create_document(doc: DocumentCreate):
    """Create a new document."""
    service = IngestionService()

    result = await service.ingest_document(doc.model_dump())

    pool = service.get_postgres()
    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            "SELECT * FROM documents WHERE id = $1",
            result["id"],
        )

    if not row:
        raise HTTPException(status_code=404, detail="Document not found")

    return Document(
        id=str(row["id"]),
        title=row["title"],
        content=row["content"],
        category=row["category"],
        tags=row["tags"] or [],
        source=row["source"],
        created_at=row["created_at"],
        updated_at=row["updated_at"],
    )


@router.get("/documents", response_model=List[Document], tags=["documents"])
async def list_documents(
    limit: int = Query(10, ge=1, le=100),
    offset: int = Query(0, ge=0),
    category: Optional[str] = None,
):
    """List documents with optional filtering."""
    from api.db.postgres import get_postgres

    pool = get_postgres()

    if category:
        async with pool.acquire() as conn:
            rows = await conn.fetch(
                """
                SELECT * FROM documents 
                WHERE category = $1
                ORDER BY created_at DESC
                LIMIT $2 OFFSET $3
                """,
                category,
                limit,
                offset,
            )
    else:
        async with pool.acquire() as conn:
            rows = await conn.fetch(
                """
                SELECT * FROM documents 
                ORDER BY created_at DESC
                LIMIT $1 OFFSET $2
                """,
                limit,
                offset,
            )

    documents = [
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

    return documents


@router.get("/documents/{doc_id}", response_model=Document, tags=["documents"])
async def get_document(doc_id: str):
    """Get a document by ID."""
    from api.db.postgres import get_postgres

    pool = get_postgres()

    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            "SELECT * FROM documents WHERE id = $1",
            doc_id,
        )

    if not row:
        raise HTTPException(status_code=404, detail="Document not found")

    return Document(
        id=str(row["id"]),
        title=row["title"],
        content=row["content"],
        category=row["category"],
        tags=row["tags"] or [],
        source=row["source"],
        created_at=row["created_at"],
        updated_at=row["updated_at"],
    )


@router.put("/documents/{doc_id}", response_model=Document, tags=["documents"])
async def update_document(doc_id: str, doc: DocumentUpdate):
    """Update a document."""
    from api.db.postgres import get_postgres

    pool = get_postgres()

    updates = []
    values = []
    param_num = 1

    if doc.title is not None:
        updates.append(f"title = ${param_num}")
        values.append(doc.title)
        param_num += 1

    if doc.content is not None:
        updates.append(f"content = ${param_num}")
        values.append(doc.content)
        param_num += 1

    if doc.category is not None:
        updates.append(f"category = ${param_num}")
        values.append(doc.category)
        param_num += 1

    if doc.tags is not None:
        updates.append(f"tags = ${param_num}")
        values.append(doc.tags)
        param_num += 1

    if doc.source is not None:
        updates.append(f"source = ${param_num}")
        values.append(doc.source)
        param_num += 1

    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")

    values.append(doc_id)

    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            f"""
            UPDATE documents 
            SET {", ".join(updates)}, updated_at = CURRENT_TIMESTAMP
            WHERE id = ${param_num}
            RETURNING *
            """,
            *values,
        )

    if not row:
        raise HTTPException(status_code=404, detail="Document not found")

    return Document(
        id=str(row["id"]),
        title=row["title"],
        content=row["content"],
        category=row["category"],
        tags=row["tags"] or [],
        source=row["source"],
        created_at=row["created_at"],
        updated_at=row["updated_at"],
    )


@router.delete("/documents/{doc_id}", tags=["documents"])
async def delete_document(doc_id: str):
    """Delete a document from all databases."""
    from api.db.postgres import get_postgres
    from api.db.qdrant import get_qdrant
    from api.db.surrealdb import get_surrealdb

    pool = get_postgres()
    async with pool.acquire() as conn:
        result = await conn.execute(
            "DELETE FROM documents WHERE id = $1",
            doc_id,
        )

    if result == "DELETE 0":
        raise HTTPException(status_code=404, detail="Document not found")

    try:
        client = get_qdrant()
        client.delete(
            collection_name="documents",
            points_selector=[doc_id],
        )
    except Exception:
        pass

    try:
        db = get_surrealdb()
        await db.query(f"DELETE documents:{doc_id}")
    except Exception:
        pass

    return {"status": "deleted", "id": doc_id}


@router.post("/documents/ingest", tags=["documents"])
async def ingest_documents(
    content: str = Query(..., description="Markdown content to ingest"),
):
    """Ingest a markdown document from content string."""
    service = IngestionService()

    doc = parse_markdown_content(content)
    result = await service.ingest_document(doc)

    return result


@router.post("/documents/ingest-directory", tags=["documents"])
async def ingest_directory(
    directory: str = Query(..., description="Directory path with markdown files"),
):
    """Ingest all markdown files from a directory."""
    service = IngestionService()

    result = await service.ingest_directory(directory)

    return result


@router.post("/search", response_model=SearchResponse, tags=["search"])
async def search_documents(query: SearchQuery):
    raise HTTPException(status_code=501, detail="Deferred to Phase 2 Wave 3")
