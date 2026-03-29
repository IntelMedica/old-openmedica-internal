from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from api.config import get_settings
from api.routers import health_router, documents_router, search


settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    from api.db.postgres import init_postgres
    from api.db.qdrant import init_qdrant
    from api.db.surrealdb import init_surrealdb

    await init_postgres()
    init_qdrant()
    await init_surrealdb()

    yield

    from api.db.postgres import close_postgres
    from api.db.qdrant import close_qdrant
    from api.db.surrealdb import close_surrealdb

    close_postgres()
    close_qdrant()
    await close_surrealdb()


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router, prefix="/api/v1", tags=["health"])
app.include_router(documents_router, prefix="/api/v1", tags=["documents"])
app.include_router(search.router, prefix="/api/v1", tags=["search"])
