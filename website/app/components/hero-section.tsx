import { ArrowRight, Zap, Shield, Users, Globe } from "lucide-react";
import Link from "next/link";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden py-32 lg:py-48">
      <div className="absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-0 h-[500px] w-[500px] -translate-x-1/2 rounded-full bg-glow-primary/20 blur-[120px]" />
        <div className="absolute left-1/4 top-1/2 h-[300px] w-[300px] -translate-x-1/2 rounded-full bg-glow-secondary/10 blur-[100px]" />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-6 inline-flex items-center rounded-full border border-glow-primary/30 bg-glow-primary/10 px-4 py-1.5 text-sm font-medium text-glow-primary">
            <Globe className="mr-2 h-4 w-4" />
            Open Source Medical AI Hub
          </div>

          <h1 className="mb-6 text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            Centralizing Medical AI
            <br />
            <span className="text-glow-primary">Democratizing Healthcare</span>
          </h1>

          <p className="mb-8 text-lg text-muted-foreground sm:text-xl">
            The open-source hub for medical AI projects, tools, and research. 
            We centralize, democratize, and federate healthcare AI — giving proper 
            credit to original builders while making these tools accessible to all.
          </p>

          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="#projects"
              className="inline-flex items-center justify-center rounded-md bg-glow-primary px-8 py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-glow-primary/25 transition-colors hover:bg-glow-primary/90"
            >
              Explore Projects
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
            <Link
              href="https://github.com/Open-Medica"
              className="inline-flex items-center justify-center rounded-md border border-border bg-background px-8 py-3 text-sm font-semibold transition-colors hover:bg-accent"
            >
              Join on GitHub
            </Link>
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-center gap-8 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-glow-primary" />
              <span>Community Driven</span>
            </div>
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-glow-primary" />
              <span>Proper Attribution</span>
            </div>
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-glow-primary" />
              <span>Always Open Source</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
