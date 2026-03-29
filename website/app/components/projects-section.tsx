import { ExternalLink, BookOpen, Terminal, Puzzle, Users, Github, Star } from "lucide-react";

const projects = [
  {
    icon: BookOpen,
    name: "Open Medical Skills",
    description:
      "Browse, create, and share AI-powered medical skills. A curated library of physician-built prompts for clinical workflows.",
    href: "https://github.com/Open-Medica/open-medical-skills",
    stars: "280+",
    contributors: "15",
    tag: "Skills Catalog",
  },
  {
    icon: Terminal,
    name: "OpenMedica CLI",
    description:
      "Command-line tools for document ingestion and multi-database search. Integrate into your research pipeline.",
    href: "https://github.com/Open-Medica/openmedica-cli",
    stars: "NEW",
    contributors: "2",
    tag: "Developer Tools",
  },
  {
    icon: Puzzle,
    name: "MCP Server",
    description:
      "Connect AI agents to clinical knowledge via Model Context Protocol. Search, lookup, and reason with medical data.",
    href: "https://github.com/Open-Medica/openmedica-mcp",
    stars: "NEW",
    contributors: "2",
    tag: "AI Integration",
  },
];

export function ProjectsSection() {
  return (
    <section id="projects" className="py-24 bg-card/50">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="mb-4 text-3xl font-bold tracking-tight sm:text-4xl">
            The Open-Source <span className="text-glow-primary">Medical AI Hub</span>
          </h2>
          <p className="text-lg text-muted-foreground">
            Centralizing, democratizing, and federating medical AI projects, tools, and research. 
            Giving proper credit to original builders while making healthcare AI accessible to all.
          </p>
        </div>

        <div className="mt-16 grid gap-6 lg:grid-cols-3">
          {projects.map((project) => (
            <a
              key={project.name}
              href={project.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative rounded-lg border border-border bg-card p-6 transition-all hover:border-glow-primary/50 hover:shadow-lg hover:shadow-glow-primary/5"
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-glow-primary/10">
                  <project.icon className="h-5 w-5 text-glow-primary" />
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-glow-primary/10 px-2 py-1 text-xs font-medium text-glow-primary">
                  {project.tag}
                  <ExternalLink className="h-3 w-3" />
                </span>
              </div>

              <h3 className="mb-2 text-lg font-semibold group-hover:text-glow-primary transition-colors">
                {project.name}
              </h3>
              <p className="text-sm text-muted-foreground">
                {project.description}
              </p>

              <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Star className="h-3 w-3" />
                  {project.stars}
                </span>
                <span className="flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  {project.contributors}
                </span>
              </div>

              <div className="mt-4 flex items-center gap-1 text-sm font-medium text-glow-primary opacity-0 transition-opacity group-hover:opacity-100">
                View on GitHub
                <ExternalLink className="h-4 w-4" />
              </div>
            </a>
          ))}
        </div>

        <div className="mt-12 rounded-lg border border-border bg-card/50 p-8 text-center">
          <h3 className="mb-4 text-xl font-semibold">Join the Movement</h3>
          <p className="mb-6 text-sm text-muted-foreground">
            Have a medical AI project, tool, or research? Contribute to the hub and get credited for your work.
            We believe in giving credit where it&apos;s due.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <a
              href="https://github.com/Open-Medica"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-glow-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-glow-primary/90"
            >
              <Github className="h-4 w-4" />
              Explore on GitHub
            </a>
            <a
              href="#contact"
              className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium transition-colors hover:bg-card"
            >
              Contribute Your Project
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
