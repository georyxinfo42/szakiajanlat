import type { Metadata, Viewport } from "next";
import { Archivo, Hanken_Grotesk } from "next/font/google";
import "./globals.css";

// Self-hosted at build time (no request to Google at runtime). The width axis gives the 108% headings.
const archivo = Archivo({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });
// the app's own type (PANEL-MINTA-3)
const hanken = Hanken_Grotesk({ subsets: ["latin", "latin-ext"], variable: "--font-hanken", display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "SzakiAjánlat: árajánlat szakiknak",
    template: "%s | SzakiAjánlat",
  },
  description:
    "Bemondod a munkát, kész az árajánlat. A te áraiddal számol, az ügyfél linken kapja meg.",
  applicationName: "SzakiAjánlat",
  appleWebApp: { capable: true, title: "SzakiAjánlat", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0b6b4b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="hu" className={`${archivo.variable} ${hanken.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
