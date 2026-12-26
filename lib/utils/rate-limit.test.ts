import { afterAll, describe, it, expect, vi } from "vitest";

import { checkRateLimit, getClientIp } from "@/lib/utils/rate-limit";

// Check the defaults even when the browser harness raises the per-IP limit.
// Never send test requests to an operator's configured Redis instance.
vi.hoisted(() => {
  for (const key of [
    "RATE_LIMIT_PER_IP_MAX", "RATE_LIMIT_GLOBAL_MAX", "RATE_LIMIT_TRUST_PROXY",
    "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "KV_REST_API_URL", "KV_REST_API_TOKEN",
  ]) vi.stubEnv(key, undefined);
});

afterAll(() => vi.unstubAllEnvs());

describe("rate limiter (in-memory fallback)", () => {
  it("allows requests up to the per-IP limit, then blocks", async () => {
    const ip = "203.0.113.7"; // a unique bucket for this test
    const results = [];
    for (let i = 0; i < 12; i++) {
      results.push(await checkRateLimit(ip));
    }
    // Default per-IP max is 10 per minute.
    expect(results.slice(0, 10).every((r) => r.success)).toBe(true);
    expect(results[10].success).toBe(false);
    expect(results[10].resetAfter).toBeGreaterThan(0);
  });

  it("extracts the client IP from x-forwarded-for", () => {
    const req = new Request("http://localhost/api/chat", {
      method: "POST",
      headers: { "x-forwarded-for": "198.51.100.9, 10.0.0.1" },
    });
    expect(getClientIp(req)).toBe("198.51.100.9");
  });

  it("falls back to 'unknown' with no proxy headers", () => {
    const req = new Request("http://localhost/api/chat", { method: "POST" });
    expect(getClientIp(req)).toBe("unknown");
  });

  it("ignores spoofable proxy headers when RATE_LIMIT_TRUST_PROXY=false", () => {
    // A self-hosted deploy with no header-normalizing proxy: a client-set
    // x-forwarded-for must not mint a fresh per-IP bucket per request.
    vi.stubEnv("RATE_LIMIT_TRUST_PROXY", "false");
    try {
      const req = new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "x-forwarded-for": "198.51.100.9" },
      });
      expect(getClientIp(req)).toBe("unknown");
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
