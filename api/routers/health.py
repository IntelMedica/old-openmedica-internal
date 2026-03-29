from fastapi import APIRouter
from pydantic import BaseModel

from api.db.postgres import get_postgres
from api.db.qdrant import get_qdrant
from api.db.surrealdb import get_surrealdb

router = APIRouter()


class HealthResponse(BaseModel):
    status: str
    version: str
    services: dict


@router.get("/health", response_model=HealthResponse)
async def health_check():
    from api.config import get_settings

    settings = get_settings()

    services = {
        "postgres": "unknown",
        "qdrant": "unknown",
        "surrealdb": "unknown",
    }

    try:
        pool = get_postgres()
        async with pool.acquire() as conn:
            await conn.fetchval("SELECT 1")
        services["postgres"] = "healthy"
    except Exception:
        services["postgres"] = "unhealthy"

    try:
        client = get_qdrant()
        client.get_collections()
        services["qdrant"] = "healthy"
    except Exception:
        services["qdrant"] = "unhealthy"

    try:
        db = get_surrealdb()
        await db.query("SELECT 1")
        services["surrealdb"] = "healthy"
    except Exception:
        services["surrealdb"] = "unhealthy"

    overall = (
        "healthy" if all(s == "healthy" for s in services.values()) else "degraded"
    )

    return HealthResponse(
        status=overall,
        version=settings.app_version,
        services=services,
    )
