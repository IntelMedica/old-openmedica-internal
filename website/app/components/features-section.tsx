import {
  Search,
  Database,
  Bot,
  FileText,
  Lock,
  Layers,
} from "lucide-react";

const features = [
  {
    icon: Search,
    title: "Multi-Database Search",
    description:
      "Search across PostgreSQL (full-text), Qdrant (semantic vectors), and SurrealDB (relationships) simultaneously. Get comprehensive results from a single query.",
  },
  {
    icon: Database,
    title: "Document Ingestion",
    description:
      "Upload research documents in markdown format. Our pipeline automatically generates embeddings, indexes content, and builds relationship graphs.",
  },
  {
    icon: Bot,
    title: "AI Agent Integration",
    description:
      "Connect to AI agents via MCP (Model Context Protocol). Let agents search clinical literature and lookup drug information as part of their reasoning.",
  },
  {
    icon: FileText,
    title: "CLI Tools",
    description:
      "Powerful command-line interface for document management and search. Perfect for batch operations and integration with existing workflows.",
  },
  {
    icon: Lock,
    title: "Privacy-First Design",
    description:
      "Local embeddings via Ollama mean your data never leaves your infrastructure. HIPAA compliant architecture with AES-256 encryption.",
  },
  {
    icon: Layers,
    title: "Extensible Platform",
    description:
      "Built on open standards with FastAPI backend. Add custom tools, integrate with EHR systems, or build new search pipelines.",
  },
];

export function FeaturesSection() {
  return (
    <section id="features" className="py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="mb-4 text-3xl font-bold tracking-tight sm:text-4xl">
            Research Tools Built for{" "}
            <span className="text-glow-primary">Medical Professionals</span>
          </h2>
          <p className="text-lg text-muted-foreground">
            Everything you need to access, search, and analyze clinical evidence
            — designed to inform without prescribing.
          </p>
        </div>

        <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="relative rounded-lg border border-border bg-card p-6 transition-colors hover:border-glow-primary/50"
            >
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-glow-primary/10">
                <feature.icon className="h-6 w-6 text-glow-primary" />
              </div>
              <h3 className="mb-2 text-lg font-semibold">{feature.title}</h3>
              <p className="text-sm text-muted-foreground">
                {feature.description}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-16 rounded-lg border border-border bg-card p-8">
          <div className="grid gap-8 md:grid-cols-2">
            <div>
              <h3 className="mb-4 text-lg font-semibold">
                Traditional Research Tools
              </h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <span className="text-destructive">✗</span>
                  Separate databases for different query types
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-destructive">✗</span>
                  Manual document organization
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-destructive">✗</span>
                  Cloud-only embedding APIs
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-destructive">✗</span>
                  No AI agent integration
                </li>
              </ul>
            </div>
            <div>
              <h3 className="mb-4 text-lg font-semibold text-glow-primary">
                OpenMedica Platform
              </h3>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <span className="text-glow-primary">✓</span>
                  Unified search across all databases
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-glow-primary">✓</span>
                  Automatic indexing and relationship mapping
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-glow-primary">✓</span>
                  Local embeddings via Ollama
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-glow-primary">✓</span>
                  MCP server for AI agents
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
