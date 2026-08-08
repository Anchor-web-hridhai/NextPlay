import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { Archivo, Inter } from "next/font/google";

import { ThemeScript } from "@/components/theme/theme-script";
import { BRAND } from "@/lib/brand";
import "./globals.css";

/** Display face: condensed, athletic, holds up in uppercase for names and stats. */
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  display: "swap",
});

/** Body face. */
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${BRAND.name} — ${BRAND.tagline}`,
    template: `%s · ${BRAND.name}`,
  },
  description: BRAND.description,
  applicationName: BRAND.name,
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0b" },
    { media: "(prefers-color-scheme: light)", color: "#faf9f7" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The theme script mutates <html> before React hydrates, which is exactly
    // the mismatch suppressHydrationWarning exists for.
    <html
      lang="en"
      suppressHydrationWarning
      className={`${archivo.variable} ${inter.variable} h-full antialiased`}
    >
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
