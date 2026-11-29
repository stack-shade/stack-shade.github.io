import type { Metadata } from "next";
import Script from "next/script";
// globals.css must load first: it declares the cascade-layer order.
import "./globals.css";
import { Providers } from "./providers";
import { SiteShell } from "@/components/site-shell";

export const metadata: Metadata = {
  metadataBase: new URL("https://stack-shade.github.io"),
  title: {
    default: "StackShade — Learn Faster, Remember Longer",
    template: "%s | StackShade",
  },
  description:
    "Visual explanations of networking, system design, backend engineering, DevOps and AI, from the StackShade YouTube channel.",
  keywords: [
    "computer science",
    "DSA",
    "system design",
    "backend engineering",
    "DevOps",
    "computer networks",
    "artificial intelligence",
    "natural language processing",
    "machine learning",
    "LLM",
    "RAG",
    "technical education",
  ],
  authors: [{ name: "StackShade" }],
  creator: "StackShade",
  publisher: "StackShade",
  verification: { google: "_rPi-600gMFYjNa9qzMTuIQg1_aey417EeAdaiIqgFg" },
  other: { "google-adsense-account": "ca-pub-1828915420581549" },
  manifest: "/manifest.json",
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    shortcut: "/favicon.svg",
    apple: "/apple-touch-icon.svg",
  },
  openGraph: {
    type: "website",
    siteName: "StackShade",
    title: "StackShade — Learn Faster, Remember Longer",
    description:
      "Visual explanations of DSA patterns, system design, backend engineering, DevOps, Next.js, and AI engineering.",
    url: "https://stack-shade.github.io/",
    images: [{ url: "https://stack-shade.github.io/og-image.svg", width: 1200, height: 630, type: "image/svg+xml", alt: "StackShade — Learn Faster, Remember Longer" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "StackShade — Learn Faster, Remember Longer",
    description:
      "Visual explanations of DSA patterns, system design, backend engineering, DevOps, Next.js, and AI engineering.",
    images: ["https://stack-shade.github.io/og-image.svg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="alternate" type="text/plain" href="/llms.txt" title="LLM-readable site index" />
        <link rel="alternate" type="text/plain" href="/llms-full.txt" title="LLM-readable detailed site index" />
        <Script id="stackshade-theme-init" strategy="beforeInteractive">
          {`try{const s=localStorage.getItem("stackshade-theme");const d=s?s==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.dataset.theme=d?"dark":"light";document.documentElement.classList.toggle("dark",d)}catch(e){}`}
        </Script>
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "WebSite",
                  name: "StackShade",
                  url: "https://stack-shade.github.io/",
                  description: "A technical learning library for computer science and software engineering.",
                  inLanguage: "en",
                },
                {
                  "@type": "Organization",
                  name: "StackShade",
                  url: "https://stack-shade.github.io/",
                  logo: "https://stack-shade.github.io/logo.svg",
                },
              ],
            }),
          }}
        />
        <Providers>
          <SiteShell>{children}</SiteShell>
        </Providers>
        <Script
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1828915420581549"
          strategy="afterInteractive"
          crossOrigin="anonymous"
        />
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-QDGSX2YTBT"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-QDGSX2YTBT');
          `}
        </Script>
      </body>
    </html>
  );
}
