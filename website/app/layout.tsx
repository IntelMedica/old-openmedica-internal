import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { Navbar } from "@/app/components/navbar";
import { Footer } from "@/app/components/footer";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://openmedica.dev"),
  icons: {
    icon: "/favicon.png",
    apple: "/favicon.png",
  },
  title: {
    default: "OpenMedica - Medical AI Research Tools",
    template: "%s | OpenMedica",
  },
  description:
    "Open-source medical AI research tools for physicians and researchers. Access clinical evidence through AI agents that inform without prescribing. HIPAA compliant.",
  keywords: [
    "medical AI",
    "clinical research",
    "AI agents",
    "medical literature search",
    "drug interaction lookup",
    "FHIR",
    "HIPAA compliant",
    "open source healthcare",
    "medical documentation",
    "clinical decision support",
  ],
  authors: [{ name: "IntelMedica LLC" }],
  creator: "IntelMedica LLC",
  publisher: "IntelMedica LLC",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://openmedica.dev",
    siteName: "OpenMedica",
    title: "OpenMedica - Medical AI Research Tools",
    description:
      "Open-source medical AI research tools for physicians and researchers. HIPAA compliant.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "OpenMedica - Medical AI Research Tools",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "OpenMedica - Medical AI Research Tools",
    description:
      "Open-source medical AI research tools for physicians and researchers.",
    images: ["/og-image.png"],
    creator: "@intelmedica",
  },
  alternates: {
    canonical: "https://openmedica.dev",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "MedicalOrganization",
              name: "OpenMedica",
              description:
                "Open-source medical AI research tools for physicians and researchers",
              url: "https://openmedica.dev",
              logo: "https://openmedica.dev/logo.png",
              sameAs: [
                "https://github.com/intelmedica/openmedica",
                "https://twitter.com/intelmedica",
              ],
              contactPoint: {
                "@type": "ContactPoint",
                contactType: "sales",
                availableLanguage: "English",
              },
              foundingOrganization: {
                "@type": "Organization",
                name: "IntelMedica LLC",
              },
              areaServed: "Worldwide",
              knowsAbout: [
                "Medical AI",
                "Clinical Research",
                "Drug Interactions",
                "FHIR",
                "HIPAA",
              ],
            }),
          }}
        />
      </head>
      <body className={inter.className}>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <main className="flex-1 pt-16">{children}</main>
            <Footer />
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
