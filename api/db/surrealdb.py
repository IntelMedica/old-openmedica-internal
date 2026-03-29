import surrealdb
from typing import Optional

_client: Optional[surrealdb.AsyncSurreal] = None


async def init_surrealdb(
    url: str = None, user: str = None, pass_: str = None
) -> surrealdb.AsyncSurreal:
    global _client
    from api.config import get_settings

    settings = get_settings()

    _client = await surrealdb.connect(
        url=settings.surrealdb_url,
        user=settings.surrealdb_user,
        pass_=settings.surrealdb_pass,
    )
    await _client.use("openmedica", "documents")
    return _client


def get_surrealdb() -> surrealdb.AsyncSurreal:
    if _client is None:
        raise RuntimeError("SurrealDB not initialized. Call init_surrealdb() first.")
    return _client


async def close_surrealdb():
    global _client
    if _client:
        await _client.close()
        _client = None
