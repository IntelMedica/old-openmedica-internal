from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class DocumentBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=500)
    content: str = Field(..., min_length=1)
    category: Optional[str] = None
    tags: list[str] = Field(default_factory=list)
    source: Optional[str] = None


class DocumentCreate(DocumentBase):
    pass


class DocumentUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    category: Optional[str] = None
    tags: Optional[list[str]] = None
    source: Optional[str] = None


class Document(DocumentBase):
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class SearchQuery(BaseModel):
    query: str = Field(..., min_length=1)
    category: Optional[str] = None
    tags: Optional[list[str]] = None
    limit: int = Field(default=10, ge=1, le=100)


class SearchResult(BaseModel):
    document: Document
    score: float
    source: str


class SearchResponse(BaseModel):
    results: list[SearchResult]
    total: int
    query: str


class CategorySearchResponse(BaseModel):
    documents: list[Document]
    total: int
    category: str


class TagsSearchResponse(BaseModel):
    documents: list[Document]
    total: int
    tags: list[str]
