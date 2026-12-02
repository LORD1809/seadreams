import type { MetadataRoute } from "next";

const siteUrl = "https://seadreamsyachtsrental.com";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...["/fleet/60-ft-yacht", "/fleet/38-ft-boat", "/fishing-trips-dubai"].map(path => ({ url: `${siteUrl}${path}`, lastModified: new Date("2026-11-02T00:00:00+04:00"), changeFrequency: "monthly" as const, priority: 0.8 })),
    {
      url: `${siteUrl}/`,
      lastModified: new Date("2026-11-02T00:00:00+04:00"),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${siteUrl}/fleet`,
      lastModified: new Date("2026-11-02T00:00:00+04:00"),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/blog/private-yacht-rental-dubai-sea-dreams`,
      lastModified: new Date("2026-11-02T00:00:00+04:00"),
      changeFrequency: "weekly",
      priority: 0.8,
    },
  ];
}
