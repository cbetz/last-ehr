import { describe, expect, it } from "vitest";

import { pageMetadata } from "@/lib/seo";

describe("pageMetadata", () => {
  it("defaults social cards to the root opengraph-image and twitter-image routes", () => {
    const metadata = pageMetadata({
      title: "Headless EHR",
      description: "A headless EHR page.",
      path: "/headless-ehr",
    });

    expect(metadata.openGraph?.images).toEqual([
      {
        url: "https://www.lastehr.com/opengraph-image",
        type: "image/png",
        width: 1200,
        height: 630,
        alt: "Last EHR: AI tools for FHIR patient charts",
      },
    ]);
    expect(metadata.twitter?.images).toEqual([
      {
        url: "https://www.lastehr.com/twitter-image",
        type: "image/png",
        width: 1200,
        height: 630,
        alt: "Last EHR: AI tools for FHIR patient charts",
      },
    ]);
  });

  it("lets a page override the card image paths and alt text", () => {
    const metadata = pageMetadata({
      title: "Write-safety benchmark",
      description: "Benchmark results.",
      path: "/benchmark",
      openGraphImagePath: "/benchmark/opengraph-image",
      twitterImagePath: "/benchmark/twitter-image",
      imageAlt: "Write-safety benchmark scorecard",
    });

    expect(metadata.openGraph?.images).toEqual([
      {
        url: "https://www.lastehr.com/benchmark/opengraph-image",
        type: "image/png",
        width: 1200,
        height: 630,
        alt: "Write-safety benchmark scorecard",
      },
    ]);
    expect(metadata.twitter?.images).toEqual([
      {
        url: "https://www.lastehr.com/benchmark/twitter-image",
        type: "image/png",
        width: 1200,
        height: 630,
        alt: "Write-safety benchmark scorecard",
      },
    ]);
  });
});
