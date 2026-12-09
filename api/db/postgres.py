import asyncpg
import os
from typing import Optional

_pool: Optional[asyncpg.Pool] = None


async def init_postgres(dsn: str = None) -> asyncpg.Pool:
    global _pool
    from api.config import get_settings

    settings = get_settings()

    _pool = await asyncpg.create_pool(
        host="100.120.120.20",
        port=5432,
        user="postgres",
        password=os.environ.get("POSTGRES_PASSWORD", ""),
        database="openmedica",
        min_size=2,
        max_size=10,
    )
    return _pool


def get_postgres() -> asyncpg.Pool:
    if _pool is None:
        raise RuntimeError("PostgreSQL not initialized. Call init_postgres() first.")
    return _pool


async def close_postgres():
    global _pool
    if _pool:
        await _pool.close()
        _pool = None
