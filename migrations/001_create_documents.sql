-- Enable pg_trgm extension for trigram search
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Create documents table
CREATE TABLE IF NOT EXISTS documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(500) NOT NULL,
    content TEXT NOT NULL,
    category VARCHAR(100),
    tags TEXT[] DEFAULT '{}',
    source VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create full-text search index using tsvector
CREATE INDEX IF NOT EXISTS idx_documents_fts ON documents 
    USING GIN (to_tsvector('english', title || ' ' || content));

-- Create trigram index for fuzzy search
CREATE INDEX IF NOT EXISTS idx_documents_trgm ON documents 
    USING GIN (title gin_trgm_ops, content gin_trgm_ops);

-- Create category index
CREATE INDEX IF NOT EXISTS idx_documents_category ON documents (category);

-- Create tags index (using array)
CREATE INDEX IF NOT EXISTS idx_documents_tags ON documents USING GIN (tags);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_documents_updated_at
    BEFORE UPDATE ON documents
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
