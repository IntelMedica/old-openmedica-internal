import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid gap-8 md:grid-cols-4">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <img src="/logo.png" alt="OpenMedica" className="h-12 w-12 rounded-lg object-cover" />
              <span className="font-bold text-xl">OpenMedica</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Open-source medical AI research tools for physicians and
              researchers.
            </p>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Product</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="#features" className="hover:text-foreground">
                  Features
                </Link>
              </li>
              <li>
                <Link href="#projects" className="hover:text-foreground">
                  Projects
                </Link>
              </li>
              <li>
                <Link
                  href="https://docs.openmedica.ai"
                  className="hover:text-foreground"
                >
                  Documentation
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Resources</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link
                  href="https://github.com/Open-Medica"
                  className="hover:text-foreground"
                >
                  GitHub
                </Link>
              </li>
              <li>
                <Link
                  href="https://github.com/intelmedica/openmedica/issues"
                  className="hover:text-foreground"
                >
                  Issues
                </Link>
              </li>
              <li>
                <Link
                  href="https://github.com/intelmedica/openmedica/discussions"
                  className="hover:text-foreground"
                >
                  Discussions
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Company</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="https://intelmedica.com" className="hover:text-foreground">
                  IntelMedica LLC
                </Link>
              </li>
              <li>
                <Link href="https://intelmedica.com/privacy" className="hover:text-foreground">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="https://intelmedica.com/terms" className="hover:text-foreground">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t border-border flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} IntelMedica LLC. All rights reserved.
          </p>
          <p className="text-sm text-muted-foreground">
            Built for research purposes. Not for clinical use.
          </p>
        </div>
      </div>
    </footer>
  );
}
