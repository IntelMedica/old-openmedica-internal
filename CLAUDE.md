<!-- GSD:project-start source:PROJECT.md -->
## Project

**OpenMedica**

Open medical AI research platform for physicians, researchers, and healthcare. The project builds open-source medical AI research tools including a website, CLI, API, and MCP server for AI agents. All tools are research tools or clinical documentation tools — **NOT clinical decision support** (deliberate FDA SaMD boundary).

**Core Value:** Physicians and researchers can access clinical evidence, drug information, and medical terminology through AI agents that inform without prescribing.

### Sub-Projects

| Project | Path | Stack | Status |
|---------|------|-------|--------|
| Open Medical Skills | `open-medical-skills/` | Astro 5, React 19, CF Pages | Active, 49 skills |

### Constraints

- **Tech stack:** Next.js + React + TailwindCSS (website), Python + FastAPI (backend)
- **Deployment:** Cloudflare Workers/Pages for website, shared infra for backend
- **PHI handling:** HIPAA non-negotiables — no PHI in logs, AES-256 at rest, TLS 1.3
- **FDA SaMD:** All tools classified as research/documentation, never clinical decision support
- **Shared infra:** K3s cluster, Supabase Postgres, Qdrant, SurrealDB, Ollama, Authentik, Vault
<!-- GSD:project-end -->

<!-- GSD:stack-start source:codebase/STACK.md -->
## Technology Stack

## Languages & Runtimes
| Language | Version | Purpose |
|----------|---------|---------|
| TypeScript | 5 | Website frontend |
| Python | 3.14+ | Backend API and ingestion pipeline |
| Bash | Any | Scripts, tooling |
## Website Stack (PRIORITY - Phase 1)
| Component | Technology | Version |
|-----------|------------|---------|
| Framework | Next.js (App Router) | 15.2.8 |
| UI Library | React | 19 |
| Styling | TailwindCSS | 4.x |
| Component Library | shadcn/ui (Radix UI) | latest |
| Icons | Lucide React | latest |
| Forms | react-hook-form + Zod | latest |
| Theming | next-themes | dark/light mode |
| Deployment | Cloudflare Workers/Pages | via wrangler |
| Package Manager | pnpm | -- |
### Website Theme (from intelmedica-website)
- Primary glow: `--glow-primary: hsl(190 85% 55%)` (cyan)
- Secondary glow: `--glow-secondary: hsl(180 90% 60%)` (turquoise)
- Dark theme: default
- Light theme: toggle support via next-themes
- Radius: `--radius: 0.5rem`
- Custom font: Pattanakarn (loaded via @font-face)
- Animations: marquee, glow-pulse, float, background-pan
### SECSOLS.io Stack Reference
| Component | Technology | Version |
|-----------|-----------|---------|
| UI Library | React | 19 |
| Build Tool | Vite | 7 |
| Styling | TailwindCSS | 4 |
| Components | shadcn/ui (New York style) | latest |
| Routing | Wouter | 3 |
| Animations | Framer Motion | latest |
| Forms | React Hook Form + Zod | latest |
| Icons | Lucide React | latest |
| Server | Express | 4 |
| Runtime | Node.js | 22+ |
| Package Manager | pnpm | 10 |
| Deployment | Cloudflare Workers/Pages | via wrangler |
- Background: Deep slate (`slate-950`, `slate-900`)
- Primary accent: Teal `#54fad7`
- Secondary accent: Gold `#bdf347`
- Fonts: Exo 2 (headings), Rajdhani (subheadings), DM Sans (body), JetBrains Mono (code)
- Dark mode default, mobile-first, WCAG 2.1 AA
## Planned Frameworks & Libraries
### Core Dependencies (from research-ingestion plan)
# scripts/research-ingestion/requirements.txt
### Planned Stack Components
| Component | Technology | Purpose |
|-----------|------------|---------|
| Web Framework | FastAPI | REST API endpoints |
| CLI Framework | Click/Typer | Command-line interface |
| Database (Primary) | PostgreSQL (Supabase) | Structured data, full-text search |
| Database (Vectors) | Qdrant | Semantic vector search |
| Database (Graph) | SurrealDB | Document relationships |
| Embeddings | Ollama + nomic-embed-text | Local embedding generation |
| MCP Server | FastMCP | Model Context Protocol for AI agents |
| Auth | Authentik | SSO with TOTP/WebAuthn |
## Configuration Management
| Config | Location | Notes |
|--------|----------|-------|
| Environment | `.env` | Never committed; `.env.example` is template |
| Secrets | HashiCorp Vault | `http://100.120.120.20:30555` |
| Project Settings | `.claude/settings.local.json` | Claude Code permissions |

### HashiCorp Vault Access
**Token**: Stored in `~/.vault-token` (auto-renewed via cron)
**Bitwarden Unlock Key**: `secret/secsols/vaultwarden` (password field)

```bash
# Get BW unlock key from Vault
vault kv get -mount=secret secsols/vaultwarden

# Unlock Bitwarden CLI
BW_SESSION=$(bw unlock "$(vault kv get -mount=secret secsols/vaultwarden -field=password)" --raw)
```

### Vault Secret Paths
| Project | Path |
|---------|------|
| openmedica | `secret/openmedica/*` |
| intelmedica | `secret/intelmedica/*` |
| secsols | `secret/secsols/*` |
## Development Tools
| Tool | Purpose |
|------|---------|
| Git | Version control |
| Python venv | Dependency isolation |
| pytest | Testing |
| uv/uvx | Python package management |
## Infrastructure Connections
| Service | Connection | Notes |
|---------|------------|-------|
| Supabase Postgres | Via pooler | Full-text search |
| Qdrant | Vector DB | Semantic search |
| SurrealDB | Graph DB | Document relationships |
| Ollama | Embeddings | Local nomic-embed-text |
| Vaultwarden/Bitwarden | Self-hosted K8s | `https://100.121.46.102:30445` |
| HashiCorp Vault | Self-hosted K8s | `http://100.120.120.20:30555` |
| PostgreSQL | K8s NodePort | `openmedica-postgres.openmedica:5432` (nodePort: 32433) |
<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->
## Conventions

## Python Code Style
| Aspect | Standard |
|--------|----------|
| Style | PEP 8 |
| Type hints | Required (Python 3.10+) |
| Docstrings | Google style |
| Line length | 88 characters (Black default) |
## Python Patterns
### Data Classes for Domain Objects
### Environment Configuration
### Error Handling
### Database Connections
## Security Conventions
### Never Commit Secrets
- `.env` files are gitignored
- Use `.env.example` as template
- Fetch secrets from environment or HashiCorp Vault
### PHI Handling
- **No PHI in logs** - Use structured logging with scrubbing
- **No PHI in error messages** - Generic error messages only
- **Local STT only** - No cloud speech-to-text for PHI audio
### Audit Logging
## File Access Patterns
### READ-ONLY Source Files
### Idempotent Operations
## Testing Conventions
### Test File Structure
### Test Naming
## Git Conventions
### Commit Messages
| Type | Format |
|------|--------|
| Feature | `feat: add document ingestion pipeline` |
| Fix | `fix: handle missing category in parser` |
| Docs | `docs: update README with setup instructions` |
| Test | `test: add parser unit tests` |
| Refactor | `refactor: extract embedding logic` |
### Branch Naming
### Protected Branches
- `main` - Production, requires PR + CEO approval
- `next` / `dev` - Integration, requires PR + CI pass
- `feature/*` - Development, branched from `next`/`dev`
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->
## Architecture

## Development Priority
| Phase | Component | Status |
|-------|-----------|--------|
| **Phase 1** | Website (Next.js) | **PRIORITY - Starting here** |
| Phase 2 | Backend API (FastAPI) | Planned |
| Phase 3 | CLI Tools (Typer) | Planned |
| Phase 4 | MCP Server | Planned |
## Website Architecture (Phase 1)
```
```
### Theming Strategy
- **Theme Provider:** `next-themes` for dark/light toggle
- **CSS Variables:** Define in `:root` / `.dark` with `@custom-variant dark`
- **Default:** Dark theme (matches intelmedica-website)
- **Toggle:** User-controllable via navbar button
## Backend Architecture (Phase 2+)
## Planned Module Structure
```
```
## Data Flow
### Document Ingestion Pipeline
```
```
### Query Flow
```
```
## Entry Points
| Entry Point | Purpose | File |
|-------------|---------|------|
| CLI | Command-line tools | `cli/main.py` |
| API | REST API server | `api/main.py` |
| MCP | AI agent tools | `mcp/server.py` |
| Ingestion | Batch import | `scripts/research-ingestion/ingest.py` |
| Search | Query interface | `scripts/research-ingestion/search.py` |
## Key Abstractions
### Data Models
| Model | Purpose | Database |
|-------|---------|----------|
| `Document` | Parsed markdown file | Postgres + SurrealDB |
| `Chunk` | Section-level document piece | Postgres + Qdrant + SurrealDB |
| `Category` | Document classification | SurrealDB |
| `Relationship` | Document cross-references | SurrealDB |
### Client Interfaces
| Interface | Implementations |
|-----------|----------------|
| `EmbeddingProvider` | Ollama (local) |
| `VectorStore` | Qdrant |
| `GraphStore` | SurrealDB |
| `SearchEngine` | PostgreSQL (full-text) |
## HIPAA Compliance Architecture
- **No PHI in application logs** - Structured logging with field-level PHI scrubbing
- **Audit logging** - Append-only audit trail for all PHI access
- **Local STT only** - No cloud speech-to-text for PHI audio
- **Encryption** - AES-256 at rest, TLS 1.3 in transit
## FDA SaMD Boundary
- **Research tools** - Not clinical decision support
- **Clinical documentation tools** - Documentation only, no prescriptions/diagnoses
- **Deliberate SaMD boundary** - No claims of diagnostic or treatment capability
<!-- GSD:architecture-end -->

<!-- GSD:workflow-start source:GSD defaults -->
## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `/gsd:quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd:debug` for investigation and bug fixing
- `/gsd:execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->



<!-- GSD:profile-start -->
## Developer Profile

> Profile not yet configured. Run `/gsd:profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
