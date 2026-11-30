import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/" }],
    sitemap: [
      "https://stack-shade.github.io/sitemap.xml",
      "https://stack-shade.github.io/courses/sitemap.xml",
    ],
    host: "https://stack-shade.github.io",
  };
}
