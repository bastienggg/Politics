import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Politics",
    short_name: "Politics",
    description: "Collectionne les figures politiques françaises, booster après booster.",
    lang: "fr",
    start_url: "/boosters",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ece9f4",
    theme_color: "#5b34c4",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
