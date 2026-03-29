-- Qdrant collection migration (created programmatically)
-- See api/db/qdrant.py for collection creation logic

-- Qdrant collection: "documents"
-- Vector size: 768 (nomic-embed-text)
-- Distance metric: Cosine

-- SurrealDB schema (created programmatically)
-- DEFINE TABLE documents SCHEMAFULL;
-- DEFINE FIELD id ON documents TYPE string;
-- DEFINE FIELD title ON documents TYPE string;
-- DEFINE FIELD content ON documents TYPE string;
-- DEFINE FIELD category ON documents TYPE option<string>;
-- DEFINE FIELD tags ON documents TYPE array;
-- DEFINE FIELD source ON documents TYPE option<string>;
-- DEFINE FIELD created_at ON documents TYPE datetime;
-- DEFINE FIELD updated_at ON documents TYPE datetime;
-- DEFINE INDEX category ON documents FIELDS category;
