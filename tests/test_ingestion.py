import pytest
from api.services.ingestion import DocumentParser, parse_markdown_content


class TestDocumentParser:
    """Tests for the document parser."""

    def test_parse_simple_markdown(self):
        """Test parsing simple markdown without frontmatter."""
        content = """# Test Document

This is the content of the document.
It has multiple lines.
"""
        parser = DocumentParser(content)
        result = parser.parse()

        assert result["title"] == "Test Document"
        assert "This is the content" in result["content"]
        assert result["category"] is None
        assert result["tags"] == []

    def test_parse_with_frontmatter(self):
        """Test parsing markdown with YAML frontmatter."""
        content = """---
title: My Document
category: research
tags: [diabetes, treatment]
source: PMID:12345
---

# Main Content

This is the main content.
"""
        parser = DocumentParser(content)
        result = parser.parse()

        assert result["title"] == "My Document"
        assert result["category"] == "research"
        assert result["tags"] == ["diabetes", "treatment"]
        assert result["source"] == "PMID:12345"
        assert "Main Content" in result["content"]

    def test_parse_tags_as_string(self):
        """Test parsing tags when stored as comma-separated string."""
        content = """---
title: Tags Test
tags: tag1, tag2, tag3
---

Content here.
"""
        parser = DocumentParser(content)
        result = parser.parse()

        assert result["tags"] == ["tag1", "tag2", "tag3"]

    def test_extract_title_from_first_h1(self):
        """Test title extraction from first H1 heading."""
        content = """# First Heading

Some content before the real title.

# Actual Title

More content.
"""
        parser = DocumentParser(content)
        result = parser.parse()

        assert result["title"] == "First Heading"

    def test_parse_empty_content(self):
        """Test parsing empty content."""
        content = ""
        parser = DocumentParser(content)
        result = parser.parse()

        assert result["title"] == "Untitled"
        assert result["content"] == ""

    def test_title_from_metadata(self):
        """Test title extraction from frontmatter takes priority."""
        content = """---
title: Metadata Title
---

# H1 Title

Content.
"""
        parser = DocumentParser(content)
        result = parser.parse()

        assert result["title"] == "Metadata Title"

    def test_no_h1_title_fallback(self):
        """Test title falls back to first line when no H1."""
        content = """Just a regular paragraph.
No heading here.
"""
        parser = DocumentParser(content)
        result = parser.parse()

        assert result["title"] == "Just a regular paragraph."

    def test_to_dict_returns_all_fields(self):
        """Test to_dict includes all expected fields."""
        content = """---
title: Test
category: test-cat
tags: [a, b]
source: test-source
---

Content here.
"""
        parser = DocumentParser(content)
        result = parser.parse()

        assert "title" in result
        assert "content" in result
        assert "category" in result
        assert "tags" in result
        assert "source" in result
        assert "metadata" in result


class TestParseMarkdownContent:
    """Tests for the parse_markdown_content function."""

    def test_basic_parsing(self):
        """Test basic markdown parsing."""
        content = """# Hello World

This is a test document.
"""
        result = parse_markdown_content(content)

        assert result["title"] == "Hello World"
        assert "test document" in result["content"]

    def test_with_metadata(self):
        """Test parsing with frontmatter metadata."""
        content = """---
category: clinical
tags: [diabetes]
source: PMID:99999
---

# Clinical Note

Patient information here.
"""
        result = parse_markdown_content(content)

        assert result["category"] == "clinical"
        assert result["tags"] == ["diabetes"]
        assert result["source"] == "PMID:99999"
