import type { MetadataRoute } from "next";

import { docsRegistry } from "@/lib/docs/registry";

const BASE_URL = "https://www.lastehr.com";

// lastModified is hardcoded per page and should be bumped when a page's
// CONTENT meaningfully changes. Using new Date() would stamp every page with
// the build time on every deploy, which tells crawlers nothing.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: BASE_URL,
      lastModified: new Date("2026-12-25"),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${BASE_URL}/headless-ehr`,
      lastModified: new Date("2026-12-25"),
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/docs`,
      lastModified: new Date("2026-12-25"),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    ...docsRegistry.map((doc) => ({
      url: `${BASE_URL}/docs/${doc.slug}`,
      lastModified: new Date(doc.lastModified),
      changeFrequency: "monthly" as const,
      priority: 0.75,
    })),
    {
      url: `${BASE_URL}/roadmap`,
      lastModified: new Date("2026-12-25"),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/medplum-ai-agent`,
      lastModified: new Date("2026-12-25"),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/approval-gated-writes`,
      lastModified: new Date("2026-12-25"),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/chat-with-fhir-data`,
      lastModified: new Date("2026-12-25"),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/compare/fhir-mcp-servers`,
      lastModified: new Date("2026-12-25"),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/benchmark`,
      lastModified: new Date("2026-12-25"),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/demo`,
      lastModified: new Date("2026-12-25"),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/privacy`,
      lastModified: new Date("2026-07-14"),
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];
}
