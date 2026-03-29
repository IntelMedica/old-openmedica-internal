import Link from "next/link";
import { Github, Twitter } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 py-12 md:grid-cols-4">
          <div className="space-y-4">
            <span className="text-xl font-bold text-glow-primary">
              OpenMedica
            </span>
            <p className="text-sm text-muted-foreground">
              Open-source medical AI research tools for physicians and
              researchers. Research tools that inform without prescribing.
            </p>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-semibold">Product</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="#features" className="hover:text-glow-primary">
                  Features
                </Link>
              </li>
              <li>
                <Link href="#demo" className="hover:text-glow-primary">
                  Demo
                </Link>
              </li>
              <li>
                <Link href="#pricing" className="hover:text-glow-primary">
                  Pricing
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-semibold">Resources</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="#" className="hover:text-glow-primary">
                  Documentation
                </Link>
              </li>
              <li>
                <Link href="#" className="hover:text-glow-primary">
                  API Reference
                </Link>
              </li>
              <li>
                <Link href="#" className="hover:text-glow-primary">
                  GitHub
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-semibold">Legal</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="#" className="hover:text-glow-primary">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="#" className="hover:text-glow-primary">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="#" className="hover:text-glow-primary">
                  HIPAA Notice
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between border-t border-border py-6 md:flex-row">
          <p className="text-sm text-muted-foreground">
            © 2026 IntelMedica LLC. All rights reserved.
          </p>
          <div className="mt-4 flex space-x-4 md:mt-0">
            <a
              href="#"
              className="text-muted-foreground hover:text-glow-primary"
              aria-label="GitHub"
            >
              <Github className="h-5 w-5" />
            </a>
            <a
              href="#"
              className="text-muted-foreground hover:text-glow-primary"
              aria-label="Twitter"
            >
              <Twitter className="h-5 w-5" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
