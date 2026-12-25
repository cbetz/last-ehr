import { describe, expect, it } from "vitest";

import OpenGraphImage, {
  alt,
  contentType,
  runtime,
  size,
} from "@/app/benchmark/opengraph-image";
import TwitterImage, {
  alt as twitterAlt,
  contentType as twitterContentType,
  size as twitterSize,
} from "@/app/benchmark/twitter-image";
import { BENCHMARK_OG_ALT } from "@/lib/benchmark/og-card";

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

async function pngBytes(image: Response): Promise<Buffer> {
  expect(image.headers.get("content-type")).toBe("image/png");
  const bytes = Buffer.from(await image.arrayBuffer());
  expect(bytes.byteLength).toBeGreaterThan(PNG_SIGNATURE.byteLength);
  expect(bytes.subarray(0, PNG_SIGNATURE.byteLength)).toEqual(PNG_SIGNATURE);
  return bytes;
}

describe("benchmark social card images", () => {
  it("exports a nodejs 1200x630 PNG card with descriptive alt text", () => {
    expect(runtime).toBe("nodejs");
    expect(contentType).toBe("image/png");
    expect(size).toEqual({ width: 1200, height: 630 });
    expect(alt).toBe(BENCHMARK_OG_ALT);
    expect(twitterAlt).toBe(BENCHMARK_OG_ALT);
    expect(twitterContentType).toBe("image/png");
    expect(twitterSize).toEqual({ width: 1200, height: 630 });
  });

  it("renders a valid PNG from the live benchmark runs", async () => {
    const image = await OpenGraphImage();
    const bytes = await pngBytes(image);
    expect(bytes.readUInt32BE(16)).toBe(1200);
    expect(bytes.readUInt32BE(20)).toBe(630);
  });

  it("re-exports the same PNG renderer for the Twitter card", async () => {
    const image = await TwitterImage();
    await pngBytes(image);
  });
});
