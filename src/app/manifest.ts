import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SzakiAjánlat: árajánlat percek alatt",
    short_name: "SzakiAjánlat",
    description: "Bemondod a munkát, kész az árajánlat. A te áraiddal számol, az ügyfél linken kapja meg.",
    id: "/app",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    lang: "hu",
    dir: "ltr",
    background_color: "#ffffff",
    theme_color: "#0b6b4b",
    categories: ["business", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Új árajánlat", url: "/app/ajanlatok/uj", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Ajánlatok", url: "/app/ajanlatok", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
