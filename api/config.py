from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    app_name: str = "OpenMedica API"
    app_version: str = "1.0.0"

    postgres_dsn: str = "postgresql://postgres:postgres@100.120.120.20:5432/openmedica"
    qdrant_url: str = "http://100.120.120.20:6333"
    surrealdb_url: str = "http://100.120.120.20:8000"
    surrealdb_user: str = "root"
    surrealdb_pass: str = "root"

    ollama_url: str = "http://100.120.120.20:11434"
    embedding_model: str = "nomic-embed-text"

    cors_origins: list[str] = ["http://localhost:3000", "http://localhost:5173"]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


@lru_cache
def get_settings() -> Settings:
    return Settings()
