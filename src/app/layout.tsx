import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "SzakiAjánlat – Árajánlat percek alatt",
    template: "%s | SzakiAjánlat",
  },
  description:
    "Profi árajánlat szakembereknek telefonról: diktáld be a munkát, és kész a PDF és az ügyfél-link.",
  applicationName: "SzakiAjánlat",
  appleWebApp: { capable: true, title: "SzakiAjánlat", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#ea580c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="hu" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
