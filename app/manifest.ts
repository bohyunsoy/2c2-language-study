import type { MetadataRoute } from "next";
export const dynamic = "force-static";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "2C2 언어 학습",
    short_name: "2C2",
    start_url: "/",
    display: "standalone",
    background_color: "#fafaf8",
    theme_color: "#3864BA",
    lang: "ko",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
