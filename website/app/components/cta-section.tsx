"use client";

import { ArrowRight, Mail, Send } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export function CTASection() {
  const [formState, setFormState] = useState({
    name: "",
    email: "",
    project: "",
    message: "",
  });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <section id="contact" className="py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <div className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-full bg-glow-primary/20">
              <Mail className="h-7 w-7 text-glow-primary" />
            </div>

            <h2 className="mb-4 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              Get In Touch
            </h2>

            <p className="mb-6 text-lg text-muted-foreground">
              Interested in contributing your medical AI project? Have questions about 
              OpenMedica? Want to collaborate? We&apos;d love to hear from you.
            </p>

            <div className="space-y-4 text-sm text-muted-foreground">
              <div className="flex items-start gap-3">
                <div className="mt-1 h-2 w-2 rounded-full bg-glow-primary" />
                <div>
                  <p className="font-medium text-foreground">Contribute Your Project</p>
                  <p>Have medical AI tools, research, or skills to share? Get credited!</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="mt-1 h-2 w-2 rounded-full bg-glow-primary" />
                <div>
                  <p className="font-medium text-foreground">Report Issues</p>
                  <p>Found a bug or have a feature request? Let us know.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="mt-1 h-2 w-2 rounded-full bg-glow-primary" />
                <div>
                  <p className="font-medium text-foreground">General Inquiries</p>
                  <p>Questions about the project, licensing, or partnership opportunities.</p>
                </div>
              </div>
            </div>

            <Link
              href="https://github.com/intelmedica"
              className="mt-6 inline-flex items-center text-sm text-glow-primary hover:underline"
            >
              View on GitHub
              <ArrowRight className="ml-1 h-4 w-4" />
            </Link>
          </div>

          <div>
            {submitted ? (
              <div className="rounded-lg border border-glow-primary/50 bg-card p-8 text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-glow-primary/20">
                  <Send className="h-6 w-6 text-glow-primary" />
                </div>
                <h3 className="mb-2 text-lg font-semibold">Message Sent!</h3>
                <p className="text-sm text-muted-foreground">
                  Thanks for reaching out. We&apos;ll get back to you soon.
                </p>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="rounded-lg border border-border bg-card p-6 space-y-4"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="name" className="block text-sm font-medium mb-1">
                      Name
                    </label>
                    <input
                      type="text"
                      id="name"
                      required
                      value={formState.name}
                      onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      placeholder="Dr. Jane Smith"
                    />
                  </div>
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      id="email"
                      required
                      value={formState.email}
                      onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      placeholder="jane@hospital.org"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="project" className="block text-sm font-medium mb-1">
                    Project / Interest
                  </label>
                  <input
                    type="text"
                    id="project"
                    value={formState.project}
                    onChange={(e) => setFormState({ ...formState, project: e.target.value })}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    placeholder="Medical imaging AI tool, clinical NLP, etc."
                  />
                </div>

                <div>
                  <label htmlFor="message" className="block text-sm font-medium mb-1">
                    Message
                  </label>
                  <textarea
                    id="message"
                    required
                    rows={4}
                    value={formState.message}
                    onChange={(e) => setFormState({ ...formState, message: e.target.value })}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
                    placeholder="Tell us about your project or how we can help..."
                  />
                </div>

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-glow-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-glow-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Send className="h-4 w-4" />
                  Send Message
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
