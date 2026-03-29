from qdrant_client import QdrantClient
from typing import Optional

_client: Optional[QdrantClient] = None
_collection_name: str = "documents"


def init_qdrant(url: str = None) -> QdrantClient:
    global _client
    from api.config import get_settings

    settings = get_settings()

    _client = QdrantClient(url=settings.qdrant_url)
    return _client


def get_qdrant() -> QdrantClient:
    if _client is None:
        raise RuntimeError("Qdrant not initialized. Call init_qdrant() first.")
    return _client


def close_qdrant():
    global _client
    _client = None
