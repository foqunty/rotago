import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "RotaGo — Türkiye gezi planı",
    short_name: "RotaGo",
    description: "81 ilde bütçene, zamanına ve ilgi alanlarına göre gezi planı; plan çevrimdışı da açılır.",
    start_url: "/trips?src=app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F8F7F2",
    theme_color: "#1F3D2B",
    lang: "tr",
    categories: ["travel", "navigation"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
    shortcuts: [
      { name: "Yeni rota", url: "/onboarding", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
      { name: "Planlarım", url: "/trips", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
