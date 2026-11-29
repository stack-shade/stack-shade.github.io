import type { MetadataRoute } from "next";
import { ARTICLES } from "@/lib/articles";
import { IMPORTED_BLOGS } from "@/lib/imported-blogs";

const BASE = "https://stack-shade.github.io";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    { path: "/", priority: 1, changeFrequency: "weekly" as const },
    { path: "/explainers", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/blog", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/about", priority: 0.45, changeFrequency: "monthly" as const },
    { path: "/resources", priority: 0.55, changeFrequency: "monthly" as const },
    { path: "/projects", priority: 0.6, changeFrequency: "monthly" as const },
    { path: "/contact", priority: 0.35, changeFrequency: "monthly" as const },
    { path: "/privacy", priority: 0.2, changeFrequency: "yearly" as const },
    { path: "/terms", priority: 0.2, changeFrequency: "yearly" as const },
    { path: "/editorial-policy", priority: 0.3, changeFrequency: "yearly" as const },
  ];

  const articleRoutes = ARTICLES.map((article) => ({
    url: BASE + "/blog/" + article.slug,
    lastModified: new Date(article.date + "T00:00:00.000Z"),
    priority: article.featured ? 0.84 : 0.7,
    changeFrequency: "monthly" as const,
  }));

  const importedArticleRoutes = IMPORTED_BLOGS.map((blog) => {
    const parsed = new Date(blog.sourceDate);
    const lastModified = Number.isNaN(parsed.getTime()) ? undefined : parsed;

    return {
      url: BASE + "/blog/" + blog.slug,
      lastModified,
      priority: 0.68,
      changeFrequency: "monthly" as const,
    };
  });

  return [
    ...staticRoutes.map((route) => ({
      url: BASE + route.path,
      priority: route.priority,
      changeFrequency: route.changeFrequency,
    })),
    ...articleRoutes,
    ...importedArticleRoutes,
  ];
}
