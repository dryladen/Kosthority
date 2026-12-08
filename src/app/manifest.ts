import type { MetadataRoute } from "next";

// ADR 0013: installable from Chrome (manifest + HTTPS is enough, no service worker needed).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kosthority",
    short_name: "Kosthority",
    description: "Buku kas kost: sewa, tagihan, dan kas dalam satu tempat.",
    lang: "id",
    start_url: "/beranda",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
