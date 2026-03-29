import re
from pathlib import Path
from typing import Optional
from datetime import datetime


class DocumentParser:
    """Parse markdown documents into structured format."""

    def __init__(self, content: str):
        self.raw_content = content
        self.metadata: dict = {}
        self.content: str = ""
        self.title: str = ""
        self.category: Optional[str] = None
        self.tags: list[str] = []
        self.source: Optional[str] = None

    def parse(self) -> dict:
        """Parse markdown and extract metadata."""
        try:
            import frontmatter

            post = frontmatter.loads(self.raw_content)
            self.metadata = dict(post.metadata)
            self.content = post.content

            self.title = self._extract_title()
            self.category = self.metadata.get("category")

            self.tags = self.metadata.get("tags", [])
            if isinstance(self.tags, str):
                self.tags = [t.strip() for t in self.tags.split(",")]

            self.source = self.metadata.get("source")

        except Exception:
            self.content = self.raw_content
            self.title = self._extract_title()

        return self.to_dict()

    def _extract_title(self) -> str:
        """Extract title from content or metadata."""
        if self.metadata.get("title"):
            return self.metadata["title"]

        match = re.search(r"^#\s+(.+)$", self.content, re.MULTILINE)
        if match:
            return match.group(1).strip()

        lines = self.content.strip().split("\n")
        if lines:
            return lines[0][:500]

        return "Untitled"

    def to_dict(self) -> dict:
        return {
            "title": self.title,
            "content": self.content,
            "category": self.category,
            "tags": self.tags,
            "source": self.source,
            "metadata": self.metadata,
        }


def parse_markdown_file(file_path: str | Path) -> dict:
    """Parse a markdown file and return structured document."""
    path = Path(file_path)
    content = path.read_text(encoding="utf-8")

    parser = DocumentParser(content)
    doc = parser.parse()
    doc["source"] = doc.get("source") or str(path)

    return doc


def parse_markdown_content(content: str) -> dict:
    """Parse markdown content string and return structured document."""
    parser = DocumentParser(content)
    return parser.parse()


class IngestionService:
    """Service for ingesting documents into all databases."""

    def __init__(self):
        from api.db.postgres import get_postgres
        from api.db.qdrant import get_qdrant
        from api.db.surrealdb import get_surrealdb
        from api.services.ollama import get_embedding

        self.get_postgres = get_postgres
        self.get_qdrant = get_qdrant
        self.get_surrealdb = get_surrealdb
        self.get_embedding = get_embedding

    async def ingest_document(self, doc: dict, doc_id: str = None) -> dict:
        """Ingest a single document into all databases."""
        import uuid

        if doc_id is None:
            doc_id = str(uuid.uuid4())

        embedding = await self.get_embedding(doc["content"])

        pg_id = await self._store_postgres(doc, doc_id)
        await self._store_qdrant(doc_id, embedding, doc)
        await self._store_surrealdb(doc_id, doc)

        return {
            "id": doc_id,
            "status": "ingested",
            "postgres": pg_id,
            "qdrant": "stored",
            "surrealdb": "stored",
        }

    async def _store_postgres(self, doc: dict, doc_id: str) -> str:
        """Store document in PostgreSQL."""
        pool = self.get_postgres()

        async with pool.acquire() as conn:
            result = await conn.fetchrow(
                """
                INSERT INTO documents (id, title, content, category, tags, source)
                VALUES ($1, $2, $3, $4, $5, $6)
                ON CONFLICT (id) DO UPDATE SET
                    title = EXCLUDED.title,
                    content = EXCLUDED.content,
                    category = EXCLUDED.category,
                    tags = EXCLUDED.tags,
                    source = EXCLUDED.source,
                    updated_at = CURRENT_TIMESTAMP
                RETURNING id
                """,
                doc_id,
                doc["title"],
                doc["content"],
                doc.get("category"),
                doc.get("tags", []),
                doc.get("source"),
            )
        return result["id"]

    async def _store_qdrant(self, doc_id: str, embedding: list[float], doc: dict):
        """Store document vectors in Qdrant."""
        client = self.get_qdrant()

        from qdrant_client.models import PointStruct, Distance, VectorParams

        try:
            client.get_collection("documents")
        except Exception:
            client.create_collection(
                collection_name="documents",
                vectors_config=VectorParams(
                    size=768,
                    distance=Distance.COSINE,
                ),
            )

        client.upsert(
            collection_name="documents",
            points=[
                PointStruct(
                    id=doc_id,
                    vector=embedding,
                    payload={
                        "title": doc["title"],
                        "content": doc["content"][:1000],
                        "category": doc.get("category"),
                        "tags": doc.get("tags", []),
                        "source": doc.get("source"),
                    },
                )
            ],
        )

    async def _store_surrealdb(self, doc_id: str, doc: dict):
        """Store document relationships in SurrealDB."""
        db = self.get_surrealdb()

        await db.create(
            "documents",
            {
                "id": doc_id,
                "title": doc["title"],
                "content": doc["content"],
                "category": doc.get("category"),
                "tags": doc.get("tags", []),
                "source": doc.get("source"),
                "created_at": datetime.utcnow().isoformat(),
                "updated_at": datetime.utcnow().isoformat(),
            },
        )

    async def ingest_directory(self, directory: str) -> dict:
        """Ingest all markdown files from a directory."""
        dir_path = Path(directory)
        if not dir_path.exists():
            raise ValueError(f"Directory not found: {directory}")

        results = []
        for md_file in dir_path.rglob("*.md"):
            try:
                doc = parse_markdown_file(md_file)
                result = await self.ingest_document(doc)
                results.append(result)
            except Exception as e:
                results.append(
                    {
                        "file": str(md_file),
                        "status": "error",
                        "error": str(e),
                    }
                )

        return {
            "total": len(results),
            "succeeded": sum(1 for r in results if r.get("status") == "ingested"),
            "failed": sum(1 for r in results if r.get("status") == "error"),
            "results": results,
        }
