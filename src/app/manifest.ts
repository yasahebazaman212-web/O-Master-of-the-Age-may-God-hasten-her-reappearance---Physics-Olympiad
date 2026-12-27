export const dynamic = "force-static";
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Physics Olympiad AI | آکادمی هوشمند المپیاد فیزیک",
    short_name: "PhysicsAI",
    description:
      "پلتفرم جامع و هوشمند آموزش فیزیک از سطح پایه و هالیدی تا المپیاد فیزیک ایران.",
    start_url: "/",
    display: "standalone",
    background_color: "#080f1e",
    theme_color: "#2563eb",
    dir: "rtl",
    lang: "fa",
    icons: [
      {
        src: "/images/logo-emblem.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
