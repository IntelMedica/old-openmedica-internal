import httpx
from typing import Optional

from api.config import get_settings


class OllamaService:
    """Service for generating embeddings via Ollama."""

    def __init__(self):
        settings = get_settings()
        self.base_url = settings.ollama_url
        self.model = settings.embedding_model
        self._client: Optional[httpx.AsyncClient] = None

    async def _get_client(self) -> httpx.AsyncClient:
        if self._client is None:
            self._client = httpx.AsyncClient(timeout=60.0)
        return self._client

    async def get_embedding(self, text: str) -> list[float]:
        """Generate embedding for text using Ollama."""
        client = await self._get_client()

        response = await client.post(
            f"{self.base_url}/api/embeddings",
            json={
                "model": self.model,
                "prompt": text,
            },
        )
        response.raise_for_status()

        data = response.json()
        return data["embedding"]

    async def get_embeddings_batch(self, texts: list[str]) -> list[list[float]]:
        """Generate embeddings for multiple texts."""
        embeddings = []
        for text in texts:
            emb = await self.get_embedding(text)
            embeddings.append(emb)
        return embeddings

    async def close(self):
        if self._client:
            await self._client.aclose()
            self._client = None


_ollama_service: Optional[OllamaService] = None


def get_ollama_service() -> OllamaService:
    global _ollama_service
    if _ollama_service is None:
        _ollama_service = OllamaService()
    return _ollama_service


async def get_embedding(text: str) -> list[float]:
    """Convenience function for getting embeddings."""
    service = get_ollama_service()
    return await service.get_embedding(text)
