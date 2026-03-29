import pytest
from unittest.mock import AsyncMock, MagicMock, patch


class TestSearchService:
    """Tests for the search service.

    Note: Full integration tests require running PostgreSQL and Qdrant instances.
    These unit tests validate schema and basic functionality.
    """

    def test_search_result_model(self):
        """Test SearchResult model structure."""
        from api.models.schemas import SearchResult, Document
        from datetime import datetime

        doc = Document(
            id="test-id",
            title="Test Document",
            content="Test content",
            category="research",
            tags=["test"],
            source="test",
            created_at=datetime.now(),
            updated_at=datetime.now(),
        )

        result = SearchResult(
            document=doc,
            score=0.95,
            source="postgres",
        )

        assert result.score == 0.95
        assert result.source == "postgres"
        assert result.document.title == "Test Document"


class TestSearchEndpoints:
    """Tests for search API endpoints."""

    def test_search_query_validation(self):
        """Test search query validation."""
        from api.models.schemas import SearchQuery

        query = SearchQuery(query="diabetes treatment")
        assert query.query == "diabetes treatment"
        assert query.limit == 10

        with pytest.raises(ValueError):
            SearchQuery(query="")

        with pytest.raises(ValueError):
            SearchQuery(query="test", limit=0)

    def test_search_query_with_filters(self):
        """Test search query with category and tags."""
        from api.models.schemas import SearchQuery

        query = SearchQuery(
            query="clinical trial",
            category="research",
            tags=["diabetes", "treatment"],
            limit=20,
        )

        assert query.category == "research"
        assert query.tags == ["diabetes", "treatment"]
        assert query.limit == 20

    def test_category_filter_validation(self):
        """Test category filter validation."""
        from api.models.schemas import CategorySearchResponse, Document
        from datetime import datetime

        response = CategorySearchResponse(
            documents=[
                Document(
                    id="123",
                    title="Test",
                    content="Content",
                    category="research",
                    tags=["diabetes"],
                    source=None,
                    created_at=datetime.now(),
                    updated_at=datetime.now(),
                )
            ],
            total=1,
            category="research",
        )

        assert len(response.documents) == 1
        assert response.category == "research"

    def test_tags_filter_validation(self):
        """Test tags filter validation."""
        from api.models.schemas import TagsSearchResponse, Document
        from datetime import datetime

        response = TagsSearchResponse(
            documents=[
                Document(
                    id="456",
                    title="Test Doc",
                    content="Content here",
                    category="clinical",
                    tags=["diabetes", "treatment"],
                    source=None,
                    created_at=datetime.now(),
                    updated_at=datetime.now(),
                )
            ],
            total=1,
            tags=["diabetes"],
        )

        assert len(response.documents) == 1
        assert "diabetes" in response.tags
