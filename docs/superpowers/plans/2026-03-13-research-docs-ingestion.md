# Research Docs Ingestion Pipeline — Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ingest 25 markdown research documents from `/home/jfmd/.jfmd/documentation/rnd/doc-assist-ai/` into Postgres (full-text search), Qdrant (semantic vector search), and SurrealDB (graph relationships) — safely, incrementally, with zero modification to source files.

**Architecture:** A Python ingestion pipeline reads markdown files (READ-ONLY), parses them into documents and section-level chunks, then inserts into three databases in sequence. Each DB serves a distinct retrieval pattern: Postgres for keyword/structured search, Qdrant for natural language semantic queries, SurrealDB for graph traversal of document relationships. All operations are idempotent (safe to re-run).

**Tech Stack:** Python 3.14, psycopg (Postgres), qdrant-client (Qdrant), surrealdb (SurrealDB), ollama (embeddings via nomic-embed-text), httpx.

---

## Safety Rules (NON-NEGOTIABLE)

1. **Source files are READ-ONLY** — never open for write, never modify, never delete
2. **New schemas/collections/namespaces only** — never touch existing data in any DB
3. **Connection strings from environment variables** — no secrets in code
4. **Idempotent operations** — safe to re-run without duplicating data (UPSERT, not INSERT)
5. **SHA256 file hashes** — detect changes, prevent stale data
6. **Each phase independently rollbackable** — DROP SCHEMA, delete collection, remove namespace

---

## Infrastructure (Verified)

| Service | Endpoint | Auth |
|---------|----------|------|
| Supabase Postgres | `postgresql://postgres.supabase-dev:<PW>@100.120.120.20:11543/postgres` | Pooler format |
| Qdrant REST | `http://100.120.120.20:31335` | No auth |
| SurrealDB | `http://100.120.120.20:31200` | root/root (default) |
| Ollama | `http://localhost:11434` | No auth |

**Embedding model:** `nomic-embed-text` via Ollama (768 dimensions, 0.3GB)

---

## File Structure

```
/home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion/
├── .env.example          # Template for connection strings
├── requirements.txt      # Python dependencies
├── parser.py             # Markdown reader + section chunker (READ-ONLY source access)
├── embedder.py           # Ollama embedding client
├── pg_ingest.py          # Postgres schema creation + ingestion
├── qdrant_ingest.py      # Qdrant collection creation + ingestion
├── surreal_ingest.py     # SurrealDB namespace + graph ingestion
├── ingest.py             # Main orchestrator (runs all three)
├── search.py             # Unified search CLI (query all 3 DBs)
└── tests/
    ├── test_parser.py    # Tests for markdown parsing + chunking
    ├── test_pg.py        # Tests for Postgres ingestion
    ├── test_qdrant.py    # Tests for Qdrant ingestion
    └── test_surreal.py   # Tests for SurrealDB ingestion
```

**Source documents (READ-ONLY, never modified):**
```
/home/jfmd/.jfmd/documentation/rnd/doc-assist-ai/
├── BENCHMARK-DATA.md             # ML benchmarks, hardware targets
├── FAX-TO-DIGITAL-RESEARCH.md    # Fax gateway, HIPAA infrastructure
├── FHIR-IMPLEMENTATION.md        # FHIR R4 standards, resource mapping
├── MODEL-RESEARCH.md             # OCR model selection (8GB VRAM)
├── MODEL-RESEARCH-v2.md          # Comprehensive OCR leaderboard
├── PORTABILITY-RESEARCH.md       # Quantization, cross-tier deployment
├── PRIOR-AUTH-RESEARCH.md        # CMS requirements, Da Vinci FHIR
├── RESEARCH-DATASETS-AND-TOOLS.md # Synthetic data tools, datasets
├── STACK-PROPOSALS.md            # 5 tech stack options
├── TRADITIONAL-OCR-RESEARCH.md   # PaddleOCR, Surya, DocTR
├── TRAINING-DATA-STRATEGY.md     # Model training data plans
├── VLM-RESEARCH.md               # Vision-language models for OCR
├── cms-developer-portal-apis.md  # 8 CMS APIs evaluation
├── AB2D-API-RESEARCH.md          # AB2D claims data API
├── FINDER-API-RESEARCH.md        # Health plan discovery API
├── PPL-API-RESEARCH.md           # Procedure price lookup API
├── DISTILLATION-PIPELINE.md      # Model distillation architecture
├── CMS-DATASET-CATALOG.md        # 21 CMS datasets (~6GB)
├── STT-MODEL-RESEARCH.md         # Speech-to-text models
└── legal-compliance/
    ├── BAA-RESEARCH.md           # Business Associate Agreements
    ├── COMPLIANCE-RESEARCH.md    # HIPAA/SOC2 compliance
    ├── DRAFT-PRIVACY-POLICY.md   # Privacy policy draft
    ├── DRAFT-TERMS-OF-SERVICE.md # Terms of service draft
    ├── FAX-EMAIL-HIPAA-RESEARCH.md # HIPAA fax/email compliance
    └── VOICE-DATA-LEGAL-RESEARCH.md # Voice recording legal analysis
```

---

## Document Categories (for tagging)

| Category | Tag | Files |
|----------|-----|-------|
| ML/AI & Model Research | `ml_ai` | 9 files |
| Legal & Compliance | `legal` | 6 files |
| Healthcare IT & Standards | `healthcare_it` | 4 files |
| Infrastructure & Integration | `infrastructure` | 3 files |
| APIs & Data Access | `apis` | 3 files |

---

## Chunk 1: Environment Setup + Parser

### Task 1: Project Scaffolding

**Files:**
- Create: `scripts/research-ingestion/requirements.txt`
- Create: `scripts/research-ingestion/.env.example`

- [ ] **Step 1: Create project directory**

```bash
mkdir -p /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion/tests
```

- [ ] **Step 2: Create requirements.txt**

```
# /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion/requirements.txt
psycopg[binary]>=3.2
qdrant-client>=1.12
surrealdb>=0.4
ollama>=0.4
httpx>=0.28
pydantic>=2.10
pytest>=8.0
```

- [ ] **Step 3: Create .env.example**

```bash
# /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion/.env.example
# Postgres (Supabase pooler)
PG_DSN=postgresql://postgres.supabase-dev:<YOUR_PASSWORD>@100.120.120.20:11543/postgres

# Qdrant
QDRANT_URL=http://100.120.120.20:31335

# SurrealDB
SURREAL_URL=http://100.120.120.20:31200
SURREAL_USER=root
SURREAL_PASS=root
SURREAL_NS=research
SURREAL_DB=padoc

# Ollama
OLLAMA_URL=http://localhost:11434

# Source (READ-ONLY)
SOURCE_DIR=/home/jfmd/.jfmd/documentation/rnd/doc-assist-ai
```

- [ ] **Step 4: Create .env from example (copy and fill in PG password)**

```bash
cd /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion
cp .env.example .env
# Edit .env — fill in the actual Postgres password from Supabase .env
```

- [ ] **Step 5: Install dependencies**

```bash
pip3 install -r requirements.txt
```

Expected: All packages install successfully.

- [ ] **Step 6: Verify connectivity to all 3 DBs + Ollama**

```bash
# Postgres
python3 -c "import psycopg; print('psycopg OK')"

# Qdrant
python3 -c "from qdrant_client import QdrantClient; c=QdrantClient(url='http://100.120.120.20:31335'); print(f'Qdrant OK: {len(c.get_collections().collections)} collections')"

# SurrealDB
python3 -c "import surrealdb; print('surrealdb OK')"

# Ollama
curl -s http://localhost:11434/api/tags | python3 -c "import sys,json; models=[m['name'] for m in json.load(sys.stdin)['models'] if 'embed' in m['name']]; print(f'Ollama OK: {models}')"
```

Expected: All four print OK with details.

- [ ] **Step 7: Commit**

```bash
cd /home/jfmd/.jfmd/projects/INTELMEDICA-COMP
git add scripts/research-ingestion/requirements.txt scripts/research-ingestion/.env.example
git commit -m "feat: scaffold research docs ingestion pipeline"
```

**NOTE:** Never commit `.env` — only `.env.example`.

---

### Task 2: Markdown Parser + Chunker

**Files:**
- Create: `scripts/research-ingestion/parser.py`
- Create: `scripts/research-ingestion/tests/test_parser.py`

- [ ] **Step 1: Write failing tests for parser**

```python
# /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion/tests/test_parser.py
import pytest
from pathlib import Path

# Will fail until parser.py is created
from parser import parse_document, chunk_document, scan_source_dir

SOURCE_DIR = Path("/home/jfmd/.jfmd/documentation/rnd/doc-assist-ai")


def test_scan_finds_all_25_files():
    files = scan_source_dir(SOURCE_DIR)
    assert len(files) == 25
    assert all(f.suffix == ".md" for f in files)


def test_parse_document_returns_metadata():
    doc = parse_document(SOURCE_DIR / "PRIOR-AUTH-RESEARCH.md")
    assert doc.filename == "PRIOR-AUTH-RESEARCH.md"
    assert doc.title  # Non-empty
    assert doc.category in ("ml_ai", "legal", "healthcare_it", "infrastructure", "apis")
    assert doc.content  # Non-empty
    assert doc.word_count > 0
    assert len(doc.file_hash) == 64  # SHA256 hex


def test_chunk_document_splits_by_headers():
    doc = parse_document(SOURCE_DIR / "PRIOR-AUTH-RESEARCH.md")
    chunks = chunk_document(doc)
    assert len(chunks) > 1  # Multiple sections
    for chunk in chunks:
        assert chunk.section_title
        assert chunk.section_level in (1, 2, 3)
        assert chunk.content
        assert chunk.word_count > 0
        assert chunk.chunk_index >= 0


def test_parse_legal_subdirectory_file():
    doc = parse_document(SOURCE_DIR / "legal-compliance" / "BAA-RESEARCH.md")
    assert doc.filename == "legal-compliance/BAA-RESEARCH.md"
    assert doc.category == "legal"


def test_source_files_not_modified():
    """Safety test: verify source files are opened read-only."""
    import os
    before = {}
    for f in scan_source_dir(SOURCE_DIR):
        stat = os.stat(f)
        before[f] = (stat.st_mtime, stat.st_size)

    # Parse all documents
    for f in scan_source_dir(SOURCE_DIR):
        parse_document(f)

    # Verify nothing changed
    for f in scan_source_dir(SOURCE_DIR):
        stat = os.stat(f)
        assert before[f] == (stat.st_mtime, stat.st_size), f"Source file modified: {f}"
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion
python3 -m pytest tests/test_parser.py -v
```

Expected: FAIL with `ModuleNotFoundError: No module named 'parser'`

- [ ] **Step 3: Implement parser.py**

```python
# /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion/parser.py
"""
Markdown document parser and section chunker.
All source file access is READ-ONLY. Files are never modified.
"""
import hashlib
import re
from dataclasses import dataclass, field
from pathlib import Path


@dataclass
class Document:
    filename: str          # Relative path from source dir
    title: str             # First H1 or filename
    category: str          # Assigned category tag
    tags: list[str] = field(default_factory=list)
    content: str = ""      # Full markdown content
    word_count: int = 0
    file_hash: str = ""    # SHA256 of content
    source_path: str = ""  # Absolute path (for reference only)


@dataclass
class Chunk:
    document_filename: str
    section_title: str
    section_level: int     # 1=H1, 2=H2, 3=H3
    content: str
    chunk_index: int
    word_count: int = 0


# Category rules based on filename/path
CATEGORY_RULES: list[tuple[str, str]] = [
    ("legal-compliance/", "legal"),
    ("MODEL-RESEARCH", "ml_ai"),
    ("VLM-RESEARCH", "ml_ai"),
    ("OCR", "ml_ai"),
    ("BENCHMARK", "ml_ai"),
    ("PORTABILITY", "ml_ai"),
    ("TRAINING", "ml_ai"),
    ("DISTILLATION", "ml_ai"),
    ("STT-MODEL", "ml_ai"),
    ("FHIR", "healthcare_it"),
    ("PRIOR-AUTH", "healthcare_it"),
    ("CMS-DATASET", "healthcare_it"),
    ("cms-developer", "apis"),
    ("AB2D-API", "apis"),
    ("FINDER-API", "apis"),
    ("PPL-API", "apis"),
    ("FAX-TO-DIGITAL", "infrastructure"),
    ("STACK-PROPOSALS", "infrastructure"),
    ("RESEARCH-DATASETS", "infrastructure"),
]


def classify_category(filename: str) -> str:
    for pattern, category in CATEGORY_RULES:
        if pattern in filename:
            return category
    return "infrastructure"  # Default fallback


def scan_source_dir(source_dir: Path) -> list[Path]:
    """Find all .md files in source directory. READ-ONLY scan."""
    files = sorted(source_dir.rglob("*.md"))
    return files


def parse_document(filepath: Path, source_dir: Path | None = None) -> Document:
    """Parse a markdown file into a Document. READ-ONLY access."""
    if source_dir is None:
        # Infer source dir (walk up until we find the known root)
        source_dir = filepath.parent
        if "legal-compliance" in str(filepath):
            source_dir = filepath.parent.parent

    # READ-ONLY: open with 'r' mode only
    content = filepath.read_text(encoding="utf-8")

    # Relative filename from source dir
    try:
        rel_path = filepath.relative_to(source_dir)
    except ValueError:
        rel_path = filepath.name
    filename = str(rel_path)

    # Extract title from first H1
    title_match = re.search(r"^#\s+(.+)$", content, re.MULTILINE)
    title = title_match.group(1).strip() if title_match else filepath.stem.replace("-", " ").title()

    # Category
    category = classify_category(filename)

    # Hash
    file_hash = hashlib.sha256(content.encode("utf-8")).hexdigest()

    # Word count
    word_count = len(content.split())

    return Document(
        filename=filename,
        title=title,
        category=category,
        content=content,
        word_count=word_count,
        file_hash=file_hash,
        source_path=str(filepath.absolute()),
    )


def chunk_document(doc: Document) -> list[Chunk]:
    """Split a document into section-level chunks by markdown headers."""
    lines = doc.content.split("\n")
    chunks: list[Chunk] = []
    current_title = doc.title
    current_level = 1
    current_lines: list[str] = []
    chunk_index = 0

    for line in lines:
        header_match = re.match(r"^(#{1,3})\s+(.+)$", line)
        if header_match:
            # Save previous chunk if it has content
            if current_lines:
                text = "\n".join(current_lines).strip()
                if text:
                    chunks.append(Chunk(
                        document_filename=doc.filename,
                        section_title=current_title,
                        section_level=current_level,
                        content=text,
                        chunk_index=chunk_index,
                        word_count=len(text.split()),
                    ))
                    chunk_index += 1

            current_level = len(header_match.group(1))
            current_title = header_match.group(2).strip()
            current_lines = []
        else:
            current_lines.append(line)

    # Don't forget the last chunk
    if current_lines:
        text = "\n".join(current_lines).strip()
        if text:
            chunks.append(Chunk(
                document_filename=doc.filename,
                section_title=current_title,
                section_level=current_level,
                content=text,
                chunk_index=chunk_index,
                word_count=len(text.split()),
            ))

    return chunks
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion
python3 -m pytest tests/test_parser.py -v
```

Expected: All 5 tests PASS.

- [ ] **Step 5: Commit**

```bash
cd /home/jfmd/.jfmd/projects/INTELMEDICA-COMP
git add scripts/research-ingestion/parser.py scripts/research-ingestion/tests/test_parser.py
git commit -m "feat: markdown parser with section chunking and category classification"
```

---

### Task 3: Embedding Client

**Files:**
- Create: `scripts/research-ingestion/embedder.py`

- [ ] **Step 1: Implement embedder.py**

```python
# /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion/embedder.py
"""
Ollama embedding client. Uses nomic-embed-text (768 dimensions).
"""
import os
import httpx

OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434")
MODEL = "nomic-embed-text"
DIMENSIONS = 768


def embed_text(text: str) -> list[float]:
    """Generate embedding for a single text string."""
    resp = httpx.post(
        f"{OLLAMA_URL}/api/embed",
        json={"model": MODEL, "input": text},
        timeout=60.0,
    )
    resp.raise_for_status()
    data = resp.json()
    embeddings = data["embeddings"][0]
    assert len(embeddings) == DIMENSIONS, f"Expected {DIMENSIONS}d, got {len(embeddings)}d"
    return embeddings


def embed_batch(texts: list[str], batch_size: int = 10) -> list[list[float]]:
    """Generate embeddings for multiple texts. Batches to avoid OOM."""
    all_embeddings = []
    for i in range(0, len(texts), batch_size):
        batch = texts[i : i + batch_size]
        resp = httpx.post(
            f"{OLLAMA_URL}/api/embed",
            json={"model": MODEL, "input": batch},
            timeout=120.0,
        )
        resp.raise_for_status()
        data = resp.json()
        all_embeddings.extend(data["embeddings"])
    return all_embeddings
```

- [ ] **Step 2: Quick smoke test**

```bash
cd /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion
python3 -c "
from embedder import embed_text
v = embed_text('prior authorization for medical procedures')
print(f'Embedding OK: {len(v)} dimensions, first 5: {v[:5]}')
"
```

Expected: `Embedding OK: 768 dimensions, first 5: [0.xxx, ...]`

- [ ] **Step 3: Commit**

```bash
cd /home/jfmd/.jfmd/projects/INTELMEDICA-COMP
git add scripts/research-ingestion/embedder.py
git commit -m "feat: Ollama embedding client for nomic-embed-text"
```

---

## Chunk 2: Postgres Ingestion

### Task 4: Postgres Schema + Ingestion

**Files:**
- Create: `scripts/research-ingestion/pg_ingest.py`
- Create: `scripts/research-ingestion/tests/test_pg.py`

- [ ] **Step 1: Write failing test**

```python
# /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion/tests/test_pg.py
import os
import pytest
import psycopg

PG_DSN = os.getenv("PG_DSN", "postgresql://postgres.supabase-dev:<YOUR_PASSWORD>@100.120.120.20:11543/postgres")


@pytest.fixture
def pg_conn():
    conn = psycopg.connect(PG_DSN)
    yield conn
    conn.close()


def test_research_schema_exists(pg_conn):
    """After ingestion, the research schema should exist."""
    from pg_ingest import ensure_schema
    ensure_schema(pg_conn)
    cur = pg_conn.execute("SELECT schema_name FROM information_schema.schemata WHERE schema_name = 'research'")
    assert cur.fetchone() is not None


def test_documents_table_populated(pg_conn):
    """After ingestion, documents table should have 25 rows."""
    cur = pg_conn.execute("SELECT count(*) FROM research.documents")
    count = cur.fetchone()[0]
    assert count == 25


def test_fulltext_search_returns_results(pg_conn):
    """Full-text search for 'HIPAA' should find compliance docs."""
    cur = pg_conn.execute("""
        SELECT filename FROM research.documents
        WHERE content_tsv @@ plainto_tsquery('english', 'HIPAA compliance')
        ORDER BY ts_rank(content_tsv, plainto_tsquery('english', 'HIPAA compliance')) DESC
        LIMIT 5
    """)
    results = [row[0] for row in cur.fetchall()]
    assert len(results) > 0
    assert any("COMPLIANCE" in r or "BAA" in r or "HIPAA" in r for r in results)


def test_chunks_table_populated(pg_conn):
    """Chunks table should have many rows (sections across all docs)."""
    cur = pg_conn.execute("SELECT count(*) FROM research.chunks")
    count = cur.fetchone()[0]
    assert count > 50  # 25 docs × avg 2+ sections each


def test_idempotent_reingest(pg_conn):
    """Running ingestion twice should not duplicate data."""
    cur = pg_conn.execute("SELECT count(*) FROM research.documents")
    count_before = cur.fetchone()[0]
    # Re-ingest would be called here — just verify count is stable
    assert count_before == 25
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion
source .env  # Load PG_DSN
python3 -m pytest tests/test_pg.py -v
```

Expected: FAIL (schema doesn't exist yet)

- [ ] **Step 3: Implement pg_ingest.py**

```python
# /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion/pg_ingest.py
"""
Postgres ingestion for research documents.
Creates 'research' schema with full-text search.
Uses UPSERT to be idempotent — safe to re-run.
"""
import os
from pathlib import Path

import psycopg

from parser import Document, Chunk, parse_document, chunk_document, scan_source_dir

PG_DSN = os.getenv("PG_DSN")


SCHEMA_SQL = """
CREATE SCHEMA IF NOT EXISTS research;

CREATE TABLE IF NOT EXISTS research.documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    filename TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    content TEXT NOT NULL,
    word_count INTEGER NOT NULL,
    file_hash TEXT NOT NULL,
    source_path TEXT NOT NULL,
    content_tsv tsvector GENERATED ALWAYS AS (
        setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
        setweight(to_tsvector('english', coalesce(content, '')), 'B')
    ) STORED,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS research.chunks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID REFERENCES research.documents(id) ON DELETE CASCADE,
    section_title TEXT NOT NULL,
    section_level INTEGER NOT NULL,
    content TEXT NOT NULL,
    chunk_index INTEGER NOT NULL,
    word_count INTEGER NOT NULL,
    content_tsv tsvector GENERATED ALWAYS AS (
        setweight(to_tsvector('english', coalesce(section_title, '')), 'A') ||
        setweight(to_tsvector('english', coalesce(content, '')), 'B')
    ) STORED,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(document_id, chunk_index)
);

CREATE INDEX IF NOT EXISTS idx_docs_tsv ON research.documents USING GIN(content_tsv);
CREATE INDEX IF NOT EXISTS idx_chunks_tsv ON research.chunks USING GIN(content_tsv);
CREATE INDEX IF NOT EXISTS idx_docs_category ON research.documents(category);
CREATE INDEX IF NOT EXISTS idx_chunks_doc_id ON research.chunks(document_id);
"""


def ensure_schema(conn: psycopg.Connection) -> None:
    """Create the research schema and tables if they don't exist."""
    conn.execute(SCHEMA_SQL)
    conn.commit()


def upsert_document(conn: psycopg.Connection, doc: Document) -> str:
    """Insert or update a document. Returns the document UUID."""
    cur = conn.execute("""
        INSERT INTO research.documents (filename, title, category, content, word_count, file_hash, source_path)
        VALUES (%(filename)s, %(title)s, %(category)s, %(content)s, %(word_count)s, %(file_hash)s, %(source_path)s)
        ON CONFLICT (filename) DO UPDATE SET
            title = EXCLUDED.title,
            category = EXCLUDED.category,
            content = EXCLUDED.content,
            word_count = EXCLUDED.word_count,
            file_hash = EXCLUDED.file_hash,
            source_path = EXCLUDED.source_path,
            updated_at = now()
        RETURNING id
    """, {
        "filename": doc.filename,
        "title": doc.title,
        "category": doc.category,
        "content": doc.content,
        "word_count": doc.word_count,
        "file_hash": doc.file_hash,
        "source_path": doc.source_path,
    })
    return str(cur.fetchone()[0])


def upsert_chunks(conn: psycopg.Connection, doc_id: str, chunks: list[Chunk]) -> int:
    """Insert or update chunks for a document. Returns count."""
    count = 0
    for chunk in chunks:
        conn.execute("""
            INSERT INTO research.chunks (document_id, section_title, section_level, content, chunk_index, word_count)
            VALUES (%(doc_id)s, %(section_title)s, %(section_level)s, %(content)s, %(chunk_index)s, %(word_count)s)
            ON CONFLICT (document_id, chunk_index) DO UPDATE SET
                section_title = EXCLUDED.section_title,
                section_level = EXCLUDED.section_level,
                content = EXCLUDED.content,
                word_count = EXCLUDED.word_count
        """, {
            "doc_id": doc_id,
            "section_title": chunk.section_title,
            "section_level": chunk.section_level,
            "content": chunk.content,
            "chunk_index": chunk.chunk_index,
            "word_count": chunk.word_count,
        })
        count += 1
    return count


def ingest_to_postgres(source_dir: Path) -> dict:
    """Full ingestion pipeline for Postgres."""
    conn = psycopg.connect(PG_DSN)
    try:
        ensure_schema(conn)

        files = scan_source_dir(source_dir)
        doc_count = 0
        chunk_count = 0

        for filepath in files:
            doc = parse_document(filepath, source_dir)
            doc_id = upsert_document(conn, doc)

            chunks = chunk_document(doc)
            chunk_count += upsert_chunks(conn, doc_id, chunks)
            doc_count += 1
            conn.commit()

            print(f"  [PG] {doc.filename}: {len(chunks)} chunks")

        return {"documents": doc_count, "chunks": chunk_count}
    finally:
        conn.close()


if __name__ == "__main__":
    source = Path(os.getenv("SOURCE_DIR", "/home/jfmd/.jfmd/documentation/rnd/doc-assist-ai"))
    result = ingest_to_postgres(source)
    print(f"\nPostgres ingestion complete: {result['documents']} docs, {result['chunks']} chunks")
```

- [ ] **Step 4: Load .env and run ingestion**

```bash
cd /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion
export $(grep -v '^#' .env | xargs)
python3 pg_ingest.py
```

Expected: 25 documents ingested with chunk counts printed.

- [ ] **Step 5: Run tests to verify they pass**

```bash
cd /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion
python3 -m pytest tests/test_pg.py -v
```

Expected: All 5 tests PASS.

- [ ] **Step 6: Verify with a manual search query**

```bash
python3 -c "
import os, psycopg
conn = psycopg.connect(os.environ['PG_DSN'])
cur = conn.execute(\"\"\"
    SELECT filename, ts_rank(content_tsv, q) AS rank
    FROM research.documents, plainto_tsquery('english', 'HIPAA fax email compliance') q
    WHERE content_tsv @@ q
    ORDER BY rank DESC LIMIT 5
\"\"\")
for row in cur: print(f'  {row[1]:.4f}  {row[0]}')
conn.close()
"
```

Expected: Legal/compliance docs ranked at top.

- [ ] **Step 7: Commit**

```bash
cd /home/jfmd/.jfmd/projects/INTELMEDICA-COMP
git add scripts/research-ingestion/pg_ingest.py scripts/research-ingestion/tests/test_pg.py
git commit -m "feat: Postgres full-text search ingestion for research docs"
```

---

## Chunk 3: Qdrant Ingestion

### Task 5: Qdrant Collection + Vector Ingestion

**Files:**
- Create: `scripts/research-ingestion/qdrant_ingest.py`
- Create: `scripts/research-ingestion/tests/test_qdrant.py`

- [ ] **Step 1: Write failing test**

```python
# /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion/tests/test_qdrant.py
import os
import pytest
from qdrant_client import QdrantClient

QDRANT_URL = os.getenv("QDRANT_URL", "http://100.120.120.20:31335")
COLLECTION = "pa_doc_research"


@pytest.fixture
def qdrant():
    return QdrantClient(url=QDRANT_URL)


def test_collection_exists(qdrant):
    collections = [c.name for c in qdrant.get_collections().collections]
    assert COLLECTION in collections


def test_collection_has_points(qdrant):
    info = qdrant.get_collection(COLLECTION)
    assert info.points_count > 50  # At least as many as chunks


def test_semantic_search_returns_results(qdrant):
    from embedder import embed_text
    query_vec = embed_text("HIPAA compliance requirements for fax transmission")
    results = qdrant.query_points(
        collection_name=COLLECTION,
        query=query_vec,
        limit=5,
    )
    assert len(results.points) > 0
    # Top result should be related to HIPAA/fax
    top = results.points[0]
    payload = top.payload
    assert any(kw in payload.get("section_title", "").lower() + payload.get("document", "").lower()
               for kw in ("hipaa", "fax", "compliance", "email"))


def test_existing_collections_untouched(qdrant):
    """Safety: verify tu_tools and tu_tools_nomic still exist."""
    collections = [c.name for c in qdrant.get_collections().collections]
    assert "tu_tools" in collections
    assert "tu_tools_nomic" in collections
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion
python3 -m pytest tests/test_qdrant.py -v
```

Expected: FAIL (collection doesn't exist)

- [ ] **Step 3: Implement qdrant_ingest.py**

```python
# /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion/qdrant_ingest.py
"""
Qdrant vector ingestion for research documents.
Creates 'pa_doc_research' collection with nomic-embed-text embeddings.
Idempotent: recreates collection on each run (vectors change if model changes).
"""
import os
import uuid
from pathlib import Path

from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams, PointStruct

from parser import parse_document, chunk_document, scan_source_dir
from embedder import embed_batch, DIMENSIONS

QDRANT_URL = os.getenv("QDRANT_URL", "http://100.120.120.20:31335")
COLLECTION = "pa_doc_research"


def ensure_collection(client: QdrantClient) -> None:
    """Create collection if it doesn't exist. Never touches other collections."""
    existing = [c.name for c in client.get_collections().collections]
    if COLLECTION not in existing:
        client.create_collection(
            collection_name=COLLECTION,
            vectors_config=VectorParams(size=DIMENSIONS, distance=Distance.COSINE),
        )
        print(f"  [Qdrant] Created collection '{COLLECTION}'")
    else:
        print(f"  [Qdrant] Collection '{COLLECTION}' already exists, will upsert")


def ingest_to_qdrant(source_dir: Path) -> dict:
    """Full ingestion pipeline for Qdrant."""
    client = QdrantClient(url=QDRANT_URL)
    ensure_collection(client)

    files = scan_source_dir(source_dir)
    total_points = 0

    for filepath in files:
        doc = parse_document(filepath, source_dir)
        chunks = chunk_document(doc)

        if not chunks:
            continue

        # Prepare texts for embedding: "section_title: content" for better retrieval
        texts = [f"{c.section_title}: {c.content[:2000]}" for c in chunks]
        embeddings = embed_batch(texts)

        # Create points with metadata payloads
        points = []
        for i, (chunk, embedding) in enumerate(zip(chunks, embeddings)):
            points.append(PointStruct(
                id=str(uuid.uuid5(uuid.NAMESPACE_URL, f"{doc.filename}:{chunk.chunk_index}")),
                vector=embedding,
                payload={
                    "document": doc.filename,
                    "document_title": doc.title,
                    "category": doc.category,
                    "section_title": chunk.section_title,
                    "section_level": chunk.section_level,
                    "chunk_index": chunk.chunk_index,
                    "word_count": chunk.word_count,
                    "content": chunk.content[:5000],  # Truncate very long sections
                },
            ))

        client.upsert(collection_name=COLLECTION, points=points)
        total_points += len(points)
        print(f"  [Qdrant] {doc.filename}: {len(points)} vectors")

    return {"points": total_points}


if __name__ == "__main__":
    source = Path(os.getenv("SOURCE_DIR", "/home/jfmd/.jfmd/documentation/rnd/doc-assist-ai"))
    result = ingest_to_qdrant(source)
    print(f"\nQdrant ingestion complete: {result['points']} vectors in '{COLLECTION}'")
```

- [ ] **Step 4: Run ingestion**

```bash
cd /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion
export $(grep -v '^#' .env | xargs)
python3 qdrant_ingest.py
```

Expected: All 25 docs embedded and upserted, with vector counts printed. This may take 1-2 minutes for embedding generation.

- [ ] **Step 5: Run tests**

```bash
python3 -m pytest tests/test_qdrant.py -v
```

Expected: All 4 tests PASS (including safety test for existing collections).

- [ ] **Step 6: Commit**

```bash
cd /home/jfmd/.jfmd/projects/INTELMEDICA-COMP
git add scripts/research-ingestion/qdrant_ingest.py scripts/research-ingestion/tests/test_qdrant.py
git commit -m "feat: Qdrant semantic vector ingestion for research docs"
```

---

## Chunk 4: SurrealDB Ingestion

### Task 6: SurrealDB Graph Model + Ingestion

**Files:**
- Create: `scripts/research-ingestion/surreal_ingest.py`
- Create: `scripts/research-ingestion/tests/test_surreal.py`

- [ ] **Step 1: Write failing test**

```python
# /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion/tests/test_surreal.py
import os
import pytest
import httpx

SURREAL_URL = os.getenv("SURREAL_URL", "http://100.120.120.20:31200")
SURREAL_NS = os.getenv("SURREAL_NS", "research")
SURREAL_DB = os.getenv("SURREAL_DB", "padoc")
SURREAL_USER = os.getenv("SURREAL_USER", "root")
SURREAL_PASS = os.getenv("SURREAL_PASS", "root")


def surreal_query(query: str) -> list:
    """Execute a SurrealQL query via HTTP."""
    resp = httpx.post(
        f"{SURREAL_URL}/sql",
        content=query,
        headers={
            "Accept": "application/json",
            "NS": SURREAL_NS,
            "DB": SURREAL_DB,
        },
        auth=(SURREAL_USER, SURREAL_PASS),
        timeout=30.0,
    )
    resp.raise_for_status()
    return resp.json()


def test_documents_exist():
    result = surreal_query("SELECT count() FROM document GROUP ALL;")
    count = result[0]["result"][0]["count"]
    assert count == 25


def test_chunks_exist():
    result = surreal_query("SELECT count() FROM chunk GROUP ALL;")
    count = result[0]["result"][0]["count"]
    assert count > 50


def test_categories_exist():
    result = surreal_query("SELECT * FROM category;")
    categories = [r["name"] for r in result[0]["result"]]
    assert "ml_ai" in categories
    assert "legal" in categories


def test_graph_traversal():
    """Traverse: find all documents in the 'legal' category via graph."""
    result = surreal_query("""
        SELECT <-belongs_to<-document.filename AS docs
        FROM category WHERE name = 'legal';
    """)
    docs = result[0]["result"][0]["docs"]
    assert len(docs) == 6  # 6 legal docs
    assert any("BAA" in d for d in docs)


def test_chunk_relationship():
    """Verify chunks are linked to their parent documents."""
    result = surreal_query("""
        SELECT ->has_chunk->chunk AS chunks
        FROM document WHERE filename = 'PRIOR-AUTH-RESEARCH.md';
    """)
    chunks = result[0]["result"][0]["chunks"]
    assert len(chunks) > 1
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion
python3 -m pytest tests/test_surreal.py -v
```

Expected: FAIL (no data in SurrealDB yet)

- [ ] **Step 3: Implement surreal_ingest.py**

```python
# /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion/surreal_ingest.py
"""
SurrealDB graph ingestion for research documents.
Creates namespace 'research', database 'padoc'.
Models documents, chunks, categories as graph nodes with relationships.
Idempotent: uses content-addressed IDs.
"""
import os
import re
from pathlib import Path

import httpx

from parser import Document, Chunk, parse_document, chunk_document, scan_source_dir

SURREAL_URL = os.getenv("SURREAL_URL", "http://100.120.120.20:31200")
SURREAL_NS = os.getenv("SURREAL_NS", "research")
SURREAL_DB = os.getenv("SURREAL_DB", "padoc")
SURREAL_USER = os.getenv("SURREAL_USER", "root")
SURREAL_PASS = os.getenv("SURREAL_PASS", "root")


def surreal_query(query: str) -> list:
    """Execute a SurrealQL query via HTTP."""
    resp = httpx.post(
        f"{SURREAL_URL}/sql",
        content=query,
        headers={
            "Accept": "application/json",
            "NS": SURREAL_NS,
            "DB": SURREAL_DB,
        },
        auth=(SURREAL_USER, SURREAL_PASS),
        timeout=30.0,
    )
    resp.raise_for_status()
    return resp.json()


def safe_id(name: str) -> str:
    """Convert a filename/string to a safe SurrealDB record ID."""
    return re.sub(r"[^a-zA-Z0-9_]", "_", name).strip("_").lower()


def ensure_schema() -> None:
    """Define tables and fields. Idempotent."""
    surreal_query("""
        DEFINE TABLE IF NOT EXISTS document SCHEMAFULL;
        DEFINE FIELD IF NOT EXISTS filename ON document TYPE string;
        DEFINE FIELD IF NOT EXISTS title ON document TYPE string;
        DEFINE FIELD IF NOT EXISTS category ON document TYPE string;
        DEFINE FIELD IF NOT EXISTS content ON document TYPE string;
        DEFINE FIELD IF NOT EXISTS word_count ON document TYPE int;
        DEFINE FIELD IF NOT EXISTS file_hash ON document TYPE string;
        DEFINE FIELD IF NOT EXISTS created_at ON document TYPE datetime DEFAULT time::now();
        DEFINE INDEX IF NOT EXISTS idx_doc_filename ON document FIELDS filename UNIQUE;

        DEFINE TABLE IF NOT EXISTS chunk SCHEMAFULL;
        DEFINE FIELD IF NOT EXISTS section_title ON chunk TYPE string;
        DEFINE FIELD IF NOT EXISTS section_level ON chunk TYPE int;
        DEFINE FIELD IF NOT EXISTS content ON chunk TYPE string;
        DEFINE FIELD IF NOT EXISTS chunk_index ON chunk TYPE int;
        DEFINE FIELD IF NOT EXISTS word_count ON chunk TYPE int;

        DEFINE TABLE IF NOT EXISTS category SCHEMAFULL;
        DEFINE FIELD IF NOT EXISTS name ON category TYPE string;
        DEFINE FIELD IF NOT EXISTS description ON category TYPE string;
        DEFINE INDEX IF NOT EXISTS idx_cat_name ON category FIELDS name UNIQUE;

        DEFINE TABLE IF NOT EXISTS belongs_to TYPE RELATION FROM document TO category SCHEMAFULL;
        DEFINE TABLE IF NOT EXISTS has_chunk TYPE RELATION FROM document TO chunk SCHEMAFULL;
        DEFINE TABLE IF NOT EXISTS relates_to TYPE RELATION FROM document TO document SCHEMAFULL;
        DEFINE FIELD IF NOT EXISTS reason ON relates_to TYPE string;
    """)
    print("  [Surreal] Schema defined")


CATEGORIES = {
    "ml_ai": "Machine learning, AI models, OCR, VLM, STT, benchmarks, training",
    "legal": "Legal compliance, HIPAA, BAA, privacy policy, terms of service",
    "healthcare_it": "Healthcare IT standards, FHIR, CMS, prior authorization",
    "infrastructure": "System architecture, stack proposals, data tools",
    "apis": "CMS APIs, external data access, developer portals",
}


def seed_categories() -> None:
    """Create category nodes."""
    for name, description in CATEGORIES.items():
        surreal_query(f"""
            CREATE category:{name} CONTENT {{
                name: '{name}',
                description: '{description.replace("'", "''")}'
            }};
        """)
    print(f"  [Surreal] {len(CATEGORIES)} categories seeded")


def upsert_document(doc: Document) -> str:
    """Insert or update a document node. Returns record ID."""
    doc_id = safe_id(doc.filename)
    # Escape single quotes in content
    content_escaped = doc.content.replace("\\", "\\\\").replace("'", "\\'")
    title_escaped = doc.title.replace("\\", "\\\\").replace("'", "\\'")

    surreal_query(f"""
        UPSERT document:{doc_id} CONTENT {{
            filename: '{doc.filename}',
            title: '{title_escaped}',
            category: '{doc.category}',
            content: '{content_escaped}',
            word_count: {doc.word_count},
            file_hash: '{doc.file_hash}'
        }};
    """)

    # Create belongs_to relationship
    surreal_query(f"""
        RELATE document:{doc_id}->belongs_to->category:{doc.category};
    """)

    return f"document:{doc_id}"


def upsert_chunks(doc: Document, chunks: list[Chunk]) -> int:
    """Insert chunks and link to document."""
    doc_id = safe_id(doc.filename)
    count = 0

    for chunk in chunks:
        chunk_id = f"{doc_id}_c{chunk.chunk_index}"
        content_escaped = chunk.content.replace("\\", "\\\\").replace("'", "\\'")
        title_escaped = chunk.section_title.replace("\\", "\\\\").replace("'", "\\'")

        surreal_query(f"""
            UPSERT chunk:{chunk_id} CONTENT {{
                section_title: '{title_escaped}',
                section_level: {chunk.section_level},
                content: '{content_escaped}',
                chunk_index: {chunk.chunk_index},
                word_count: {chunk.word_count}
            }};
        """)

        surreal_query(f"""
            RELATE document:{doc_id}->has_chunk->chunk:{chunk_id};
        """)
        count += 1

    return count


# Cross-reference relationships between documents
RELATIONSHIPS = [
    ("FAX-TO-DIGITAL-RESEARCH.md", "legal-compliance/FAX-EMAIL-HIPAA-RESEARCH.md", "HIPAA compliance for fax infrastructure"),
    ("MODEL-RESEARCH.md", "MODEL-RESEARCH-v2.md", "v2 expands on original model research"),
    ("MODEL-RESEARCH-v2.md", "BENCHMARK-DATA.md", "Benchmarks validate model selections"),
    ("MODEL-RESEARCH-v2.md", "PORTABILITY-RESEARCH.md", "Quantization affects model deployment"),
    ("VLM-RESEARCH.md", "MODEL-RESEARCH-v2.md", "VLMs complement traditional OCR models"),
    ("TRAINING-DATA-STRATEGY.md", "DISTILLATION-PIPELINE.md", "Training feeds into distillation"),
    ("TRAINING-DATA-STRATEGY.md", "RESEARCH-DATASETS-AND-TOOLS.md", "Datasets used in training"),
    ("PRIOR-AUTH-RESEARCH.md", "FHIR-IMPLEMENTATION.md", "FHIR implements PA requirements"),
    ("PRIOR-AUTH-RESEARCH.md", "cms-developer-portal-apis.md", "CMS APIs serve PA data"),
    ("legal-compliance/COMPLIANCE-RESEARCH.md", "legal-compliance/BAA-RESEARCH.md", "BAA is subset of compliance"),
    ("legal-compliance/COMPLIANCE-RESEARCH.md", "legal-compliance/DRAFT-PRIVACY-POLICY.md", "Privacy policy implements compliance"),
    ("legal-compliance/COMPLIANCE-RESEARCH.md", "legal-compliance/DRAFT-TERMS-OF-SERVICE.md", "ToS implements compliance"),
    ("legal-compliance/VOICE-DATA-LEGAL-RESEARCH.md", "STT-MODEL-RESEARCH.md", "Legal constraints on STT usage"),
    ("CMS-DATASET-CATALOG.md", "cms-developer-portal-apis.md", "APIs provide access to datasets"),
    ("AB2D-API-RESEARCH.md", "cms-developer-portal-apis.md", "AB2D is one of the CMS APIs"),
    ("FINDER-API-RESEARCH.md", "cms-developer-portal-apis.md", "Finder is one of the CMS APIs"),
    ("PPL-API-RESEARCH.md", "cms-developer-portal-apis.md", "PPL is one of the CMS APIs"),
    ("STACK-PROPOSALS.md", "MODEL-RESEARCH-v2.md", "Stack choices depend on model requirements"),
]


def create_relationships() -> None:
    """Create relates_to edges between documents."""
    for from_file, to_file, reason in RELATIONSHIPS:
        from_id = safe_id(from_file)
        to_id = safe_id(to_file)
        reason_escaped = reason.replace("'", "\\'")
        surreal_query(f"""
            RELATE document:{from_id}->relates_to->document:{to_id}
            CONTENT {{ reason: '{reason_escaped}' }};
        """)
    print(f"  [Surreal] {len(RELATIONSHIPS)} relationships created")


def ingest_to_surrealdb(source_dir: Path) -> dict:
    """Full ingestion pipeline for SurrealDB."""
    ensure_schema()
    seed_categories()

    files = scan_source_dir(source_dir)
    doc_count = 0
    chunk_count = 0

    for filepath in files:
        doc = parse_document(filepath, source_dir)
        upsert_document(doc)
        chunks = chunk_document(doc)
        chunk_count += upsert_chunks(doc, chunks)
        doc_count += 1
        print(f"  [Surreal] {doc.filename}: {len(chunks)} chunks")

    create_relationships()

    return {"documents": doc_count, "chunks": chunk_count, "relationships": len(RELATIONSHIPS)}


if __name__ == "__main__":
    source = Path(os.getenv("SOURCE_DIR", "/home/jfmd/.jfmd/documentation/rnd/doc-assist-ai"))
    result = ingest_to_surrealdb(source)
    print(f"\nSurrealDB ingestion complete: {result['documents']} docs, {result['chunks']} chunks, {result['relationships']} relationships")
```

- [ ] **Step 4: Run ingestion**

```bash
cd /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion
export $(grep -v '^#' .env | xargs)
python3 surreal_ingest.py
```

Expected: 25 documents, chunks, 5 categories, 18 relationships created.

- [ ] **Step 5: Run tests**

```bash
python3 -m pytest tests/test_surreal.py -v
```

Expected: All 5 tests PASS.

- [ ] **Step 6: Verify graph traversal manually**

```bash
python3 -c "
from surreal_ingest import surreal_query
# Find all docs related to PRIOR-AUTH-RESEARCH
result = surreal_query('''
    SELECT ->relates_to->document.{filename, title} AS related
    FROM document WHERE filename = \"PRIOR-AUTH-RESEARCH.md\";
''')
print('Related to PRIOR-AUTH-RESEARCH:')
for doc in result[0]['result'][0]['related']:
    print(f'  → {doc[\"filename\"]}: {doc[\"title\"]}')
"
```

Expected: Shows FHIR-IMPLEMENTATION.md and cms-developer-portal-apis.md.

- [ ] **Step 7: Commit**

```bash
cd /home/jfmd/.jfmd/projects/INTELMEDICA-COMP
git add scripts/research-ingestion/surreal_ingest.py scripts/research-ingestion/tests/test_surreal.py
git commit -m "feat: SurrealDB graph ingestion with document relationships"
```

---

## Chunk 5: Main Orchestrator + Search CLI

### Task 7: Main Orchestrator

**Files:**
- Create: `scripts/research-ingestion/ingest.py`

- [ ] **Step 1: Implement ingest.py**

```python
# /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion/ingest.py
"""
Main orchestrator. Runs all three ingestion pipelines in sequence.
Usage: python3 ingest.py [--pg] [--qdrant] [--surreal] [--all]
"""
import argparse
import os
import sys
from pathlib import Path

from dotenv import load_dotenv  # Optional, falls back to env vars


def main():
    parser = argparse.ArgumentParser(description="Ingest research docs into databases")
    parser.add_argument("--pg", action="store_true", help="Ingest to Postgres only")
    parser.add_argument("--qdrant", action="store_true", help="Ingest to Qdrant only")
    parser.add_argument("--surreal", action="store_true", help="Ingest to SurrealDB only")
    parser.add_argument("--all", action="store_true", help="Ingest to all databases")
    args = parser.parse_args()

    # Load .env if it exists
    env_path = Path(__file__).parent / ".env"
    if env_path.exists():
        for line in env_path.read_text().splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                key, _, value = line.partition("=")
                os.environ.setdefault(key.strip(), value.strip())

    source_dir = Path(os.getenv("SOURCE_DIR", "/home/jfmd/.jfmd/documentation/rnd/doc-assist-ai"))

    if not source_dir.exists():
        print(f"ERROR: Source directory not found: {source_dir}")
        sys.exit(1)

    run_all = args.all or not (args.pg or args.qdrant or args.surreal)

    if args.pg or run_all:
        print("\n=== POSTGRES INGESTION ===")
        from pg_ingest import ingest_to_postgres
        result = ingest_to_postgres(source_dir)
        print(f"✓ Postgres: {result['documents']} docs, {result['chunks']} chunks\n")

    if args.qdrant or run_all:
        print("\n=== QDRANT INGESTION ===")
        from qdrant_ingest import ingest_to_qdrant
        result = ingest_to_qdrant(source_dir)
        print(f"✓ Qdrant: {result['points']} vectors\n")

    if args.surreal or run_all:
        print("\n=== SURREALDB INGESTION ===")
        from surreal_ingest import ingest_to_surrealdb
        result = ingest_to_surrealdb(source_dir)
        print(f"✓ SurrealDB: {result['documents']} docs, {result['chunks']} chunks, {result['relationships']} relationships\n")

    print("=== ALL DONE ===")


if __name__ == "__main__":
    main()
```

- [ ] **Step 2: Test full pipeline**

```bash
cd /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion
python3 ingest.py --all
```

Expected: All three DBs ingested successfully with summary counts.

- [ ] **Step 3: Commit**

```bash
cd /home/jfmd/.jfmd/projects/INTELMEDICA-COMP
git add scripts/research-ingestion/ingest.py
git commit -m "feat: main orchestrator for research docs ingestion"
```

---

### Task 8: Unified Search CLI

**Files:**
- Create: `scripts/research-ingestion/search.py`

- [ ] **Step 1: Implement search.py**

```python
# /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion/search.py
"""
Unified search across all 3 databases.
Usage: python3 search.py "your search query"
"""
import os
import sys
from pathlib import Path

# Load .env
env_path = Path(__file__).parent / ".env"
if env_path.exists():
    for line in env_path.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, _, value = line.partition("=")
            os.environ.setdefault(key.strip(), value.strip())


def search_postgres(query: str, limit: int = 5) -> list[dict]:
    """Full-text search via Postgres tsvector."""
    import psycopg
    conn = psycopg.connect(os.environ["PG_DSN"])
    try:
        cur = conn.execute("""
            SELECT filename, title, category,
                   ts_rank(content_tsv, plainto_tsquery('english', %(q)s)) AS rank,
                   ts_headline('english', content, plainto_tsquery('english', %(q)s),
                               'MaxWords=40, MinWords=20, StartSel=>>>, StopSel=<<<') AS snippet
            FROM research.documents
            WHERE content_tsv @@ plainto_tsquery('english', %(q)s)
            ORDER BY rank DESC
            LIMIT %(limit)s
        """, {"q": query, "limit": limit})
        return [{"source": "postgres", "filename": r[0], "title": r[1],
                 "category": r[2], "score": float(r[3]), "snippet": r[4]} for r in cur.fetchall()]
    finally:
        conn.close()


def search_qdrant(query: str, limit: int = 5) -> list[dict]:
    """Semantic search via Qdrant vector similarity."""
    from qdrant_client import QdrantClient
    from embedder import embed_text

    client = QdrantClient(url=os.environ.get("QDRANT_URL", "http://100.120.120.20:31335"))
    query_vec = embed_text(query)
    results = client.query_points(
        collection_name="pa_doc_research",
        query=query_vec,
        limit=limit,
    )
    return [{"source": "qdrant", "filename": p.payload["document"],
             "title": p.payload["document_title"], "section": p.payload["section_title"],
             "score": p.score, "snippet": p.payload["content"][:200]} for p in results.points]


def search_surreal_graph(query: str) -> list[dict]:
    """Graph traversal: find related documents via SurrealDB."""
    from surreal_ingest import surreal_query

    # First find matching docs by keyword in title
    keywords = query.lower().split()
    conditions = " OR ".join(f"string::lowercase(title) CONTAINS '{kw}'" for kw in keywords[:3])
    result = surreal_query(f"""
        SELECT filename, title, category,
               ->relates_to->document.{{filename, title}} AS related
        FROM document WHERE {conditions};
    """)
    docs = result[0].get("result", [])
    return [{"source": "surrealdb", "filename": d["filename"], "title": d["title"],
             "category": d["category"], "related": d.get("related", [])} for d in docs]


def main():
    if len(sys.argv) < 2:
        print("Usage: python3 search.py \"your search query\"")
        sys.exit(1)

    query = " ".join(sys.argv[1:])
    print(f"\n🔍 Searching: \"{query}\"\n")

    # Postgres full-text
    print("─── POSTGRES (Full-Text) ───")
    try:
        pg_results = search_postgres(query)
        for r in pg_results:
            print(f"  [{r['score']:.3f}] {r['filename']}")
            print(f"         {r['snippet'][:120]}...")
    except Exception as e:
        print(f"  Error: {e}")

    # Qdrant semantic
    print("\n─── QDRANT (Semantic) ───")
    try:
        qd_results = search_qdrant(query)
        for r in qd_results:
            print(f"  [{r['score']:.3f}] {r['filename']} → {r['section']}")
            print(f"         {r['snippet'][:120]}...")
    except Exception as e:
        print(f"  Error: {e}")

    # SurrealDB graph
    print("\n─── SURREALDB (Graph) ───")
    try:
        sr_results = search_surreal_graph(query)
        for r in sr_results:
            print(f"  {r['filename']} ({r['category']})")
            if r.get("related"):
                for rel in r["related"][:3]:
                    print(f"    → related: {rel['filename']}")
    except Exception as e:
        print(f"  Error: {e}")

    print()


if __name__ == "__main__":
    main()
```

- [ ] **Step 2: Test the search CLI**

```bash
cd /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion
python3 search.py "HIPAA compliance fax email"
python3 search.py "best OCR model for 8GB VRAM"
python3 search.py "prior authorization FHIR"
```

Expected: Each query returns results from all 3 databases with different rankings/perspectives.

- [ ] **Step 3: Commit**

```bash
cd /home/jfmd/.jfmd/projects/INTELMEDICA-COMP
git add scripts/research-ingestion/search.py scripts/research-ingestion/ingest.py scripts/research-ingestion/embedder.py
git commit -m "feat: unified search CLI across Postgres, Qdrant, and SurrealDB"
```

---

## Chunk 6: Verification + Rollback

### Task 9: End-to-End Verification

- [ ] **Step 1: Verify document counts across all DBs**

```bash
cd /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion

# Postgres
python3 -c "
import os, psycopg
conn = psycopg.connect(os.environ['PG_DSN'])
docs = conn.execute('SELECT count(*) FROM research.documents').fetchone()[0]
chunks = conn.execute('SELECT count(*) FROM research.chunks').fetchone()[0]
print(f'Postgres: {docs} docs, {chunks} chunks')
conn.close()
"

# Qdrant
python3 -c "
from qdrant_client import QdrantClient
c = QdrantClient(url='http://100.120.120.20:31335')
info = c.get_collection('pa_doc_research')
print(f'Qdrant: {info.points_count} vectors')
"

# SurrealDB
python3 -c "
from surreal_ingest import surreal_query
docs = surreal_query('SELECT count() FROM document GROUP ALL;')[0]['result'][0]['count']
chunks = surreal_query('SELECT count() FROM chunk GROUP ALL;')[0]['result'][0]['count']
rels = surreal_query('SELECT count() FROM relates_to GROUP ALL;')[0]['result'][0]['count']
print(f'SurrealDB: {docs} docs, {chunks} chunks, {rels} relationships')
"
```

Expected:
- Postgres: 25 docs, 100+ chunks
- Qdrant: 100+ vectors
- SurrealDB: 25 docs, 100+ chunks, 18 relationships

- [ ] **Step 2: Verify source files are untouched**

```bash
# Check modification times haven't changed
find /home/jfmd/.jfmd/documentation/rnd/doc-assist-ai -type f -newer /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion/ingest.py
```

Expected: No output (no source files modified after the script was created).

- [ ] **Step 3: Run full test suite**

```bash
cd /home/jfmd/.jfmd/projects/INTELMEDICA-COMP/scripts/research-ingestion
python3 -m pytest tests/ -v
```

Expected: All tests PASS.

---

### Rollback Commands (if needed)

**These are emergency rollback commands. Do NOT run unless something goes wrong.**

```bash
# Rollback Postgres (DROP schema and all data)
# psql $PG_DSN -c "DROP SCHEMA IF EXISTS research CASCADE;"

# Rollback Qdrant (delete collection)
# curl -X DELETE http://100.120.120.20:31335/collections/pa_doc_research

# Rollback SurrealDB (remove namespace)
# curl -X POST http://100.120.120.20:31200/sql \
#   -H "Accept: application/json" -H "NS: research" -H "DB: padoc" \
#   --user root:root \
#   --data "REMOVE DATABASE padoc; REMOVE NAMESPACE research;"
```

---

## Summary

| Phase | DB | What It Creates | Rollback |
|-------|-----|----------------|----------|
| Task 4 | Postgres | `research` schema, `documents` + `chunks` tables, GIN indexes | `DROP SCHEMA research CASCADE` |
| Task 5 | Qdrant | `pa_doc_research` collection with 768d cosine vectors | DELETE collection |
| Task 6 | SurrealDB | `research:padoc` namespace, 5 table types, 18 relationships | REMOVE DATABASE |
| Task 8 | All | Unified search CLI | Delete script |
