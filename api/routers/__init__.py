from api.routers.health import router as health_router
from api.routers import documents
from api.routers.documents import router as documents_router
from api.routers import search

__all__ = ["health_router", "documents_router", "search"]
