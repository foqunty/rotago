import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "RotaGo — İstanbul gezi planı",
    short_name: "RotaGo",
    start_url: "/trips",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#1F3D2B",
    lang: "tr",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
