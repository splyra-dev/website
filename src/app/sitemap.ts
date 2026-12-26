import type { MetadataRoute } from "next";
import { getAllDocSlugs } from "@/lib/docs";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "https://splyra.kulipai.top";

  const staticRoutes = ["", "/docs", "/docs/api", "/docs/plugins"].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
  }));

  const docRoutes = getAllDocSlugs().map((slug) => ({
    url: `${baseUrl}/docs/${slug.join("/")}`,
    lastModified: new Date(),
  }));

  return [...staticRoutes, ...docRoutes];
}
