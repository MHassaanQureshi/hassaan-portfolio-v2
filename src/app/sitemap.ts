import type { MetadataRoute } from "next";
import { site } from "@/config/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const live = Boolean(site.url) && process.env.VERCEL_ENV === "production";
  if (!live) return [];

  return [
    { url: `${site.url}/` },
    ...site.projects
      .filter((p) => Boolean(p.description))
      .map((p) => ({ url: `${site.url}/work/${p.slug}` })),
  ];
}
