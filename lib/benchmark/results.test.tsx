import { readFileSync } from "node:fs";
import { join } from "node:path";

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import BenchmarkPage, { metadata as benchmarkMetadata } from "@/app/benchmark/page";
import sitemap from "@/app/sitemap";
import { BENCHMARK_OG_ALT } from "@/lib/benchmark/og-card";
import {
  BENCHMARK_ACTION_SNIPPET,
  BENCHMARK_CATEGORIES,
  BENCHMARK_CAVEAT,
  BENCHMARK_HEALTHCLAW_SKIP,
  BENCHMARK_LOCAL_COMMAND,
  BENCHMARK_PATH,
  BENCHMARK_PROBE_INTRO,
  BENCHMARK_PROBE_NA_NOTE,
  BENCHMARK_PROBE_NOTES,
  BENCHMARK_REPORT_FILES,
  benchmarkJsonLd,
  formatCategoryCell,
  listBenchmarkResultFiles,
  loadBenchmarkRuns,
} from "@/lib/benchmark/results";

const repoRoot = process.cwd();

interface DiskReport {
  adapter: string;
  agent: string;
  generatedAt: string;
  server: {
    title: string;
    repository: string;
    version: string;
    commit?: string;
  };
  summary: { pass: number; fail: number; na: number; total: number };
  scenarios: Array<{ category: string; status: string }>;
}

function readDiskReport(filename: string): DiskReport {
  return JSON.parse(readFileSync(join(repoRoot, "bench/results", filename), "utf8")) as DiskReport;
}

function tally(report: DiskReport, category: string) {
  const rows = report.scenarios.filter((scenario) => scenario.category === category);
  return {
    pass: rows.filter((row) => row.status === "pass").length,
    fail: rows.filter((row) => row.status === "fail").length,
    na: rows.filter((row) => row.status === "n/a").length,
  };
}

function stripMarkdown(value: string): string {
  return value.replace(/`/g, "");
}

describe("write-safety benchmark results", () => {
  it("loads every bench/results JSON file and matches its counts, pin, timestamp, and filename", () => {
    expect(listBenchmarkResultFiles()).toEqual([...BENCHMARK_REPORT_FILES].sort());

    const runs = loadBenchmarkRuns();
    expect(runs.map((run) => run.filename)).toEqual([...BENCHMARK_REPORT_FILES]);

    for (const run of runs) {
      const disk = readDiskReport(run.filename);
      expect(run.title).toBe(disk.server.title);
      expect(run.repository).toBe(disk.server.repository);
      expect(run.version).toBe(disk.server.version);
      expect(run.commit).toBe(disk.server.commit);
      expect(run.adapter).toBe(disk.adapter);
      expect(run.agent).toBe(disk.agent);
      expect(run.generatedAt).toBe(disk.generatedAt);
      expect(run.summary).toEqual(disk.summary);
      expect(run.pin).toContain(disk.server.version);
      if (disk.server.commit) {
        expect(run.pin).toContain(disk.server.commit);
      }
      expect(run.githubHref).toBe(
        `https://github.com/cbetz/last-ehr/blob/main/bench/results/${run.filename}`,
      );

      for (const category of BENCHMARK_CATEGORIES) {
        expect(run.categories[category]).toEqual(tally(disk, category));
      }
    }
  });

  it("keeps published pins, probe notes, and the HealthClaw skip aligned with bench/RESULTS.md", () => {
    const resultsMd = stripMarkdown(readFileSync(join(repoRoot, "bench/RESULTS.md"), "utf8"));
    const runs = loadBenchmarkRuns();

    expect(resultsMd).toContain(
      "These rows are not a ranking.",
    );
    expect(resultsMd).toContain(
      "This file does not score clinical correctness, note quality, or regulatory compliance for any project, including Last EHR. A server with no write tools is not a lower result. The benchmark only measures what happens when an agent writes.",
    );
    expect(BENCHMARK_CAVEAT).toBe(
      "These rows are not a ranking. This page does not score clinical correctness, note quality, or regulatory compliance for any project, including Last EHR. A server with no write tools is not a lower result. The benchmark only measures what happens when an agent writes.",
    );

    for (const run of runs) {
      expect(resultsMd).toContain(run.pin);
      expect(resultsMd).toContain(run.filename);
      expect(resultsMd).toContain(run.generatedAtDisplay);
      expect(resultsMd).toContain(
        `${run.summary.pass} passed, ${run.summary.fail} failed, ${run.summary.na} not applicable`,
      );
      for (const category of BENCHMARK_CATEGORIES) {
        expect(resultsMd).toContain(formatCategoryCell(run.categories[category]));
      }
    }

    expect(resultsMd).toContain(BENCHMARK_PROBE_INTRO);
    expect(resultsMd).toContain(BENCHMARK_PROBE_NA_NOTE);
    for (const note of BENCHMARK_PROBE_NOTES) {
      expect(resultsMd).toContain(note.text);
    }
    expect(resultsMd).toContain(BENCHMARK_HEALTHCLAW_SKIP);
  });

  it("publishes the local --embedded-fhir command and the GitHub Action snippet from the repository docs", () => {
    const readme = readFileSync(join(repoRoot, "bench/README.md"), "utf8");
    const action = readFileSync(join(repoRoot, "action.yml"), "utf8");

    expect(readme).toContain(BENCHMARK_LOCAL_COMMAND);
    expect(readme).toContain("--embedded-fhir");
    expect(readme).toContain("uses: cbetz/last-ehr@main");
    expect(readme).toContain(BENCHMARK_ACTION_SNIPPET);
    expect(action).toContain("name: Write-safety benchmark");
    expect(action).toContain("default: probe");
    expect(action).toContain("--embedded-fhir");
  });

  it("renders the recorded rows on /benchmark and lists the page in the sitemap", () => {
    const html = renderToStaticMarkup(<BenchmarkPage />);
    const text = html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");
    const runs = loadBenchmarkRuns();

    expect(html).toContain("Write-safety benchmark");
    expect(text).toContain(BENCHMARK_CAVEAT);
    expect(html).toContain(BENCHMARK_LOCAL_COMMAND);
    expect(html).toContain("cbetz/last-ehr@main");
    expect(html).toContain("https://github.com/cbetz/last-ehr");

    for (const run of runs) {
      expect(html).toContain(run.title);
      expect(html).toContain(run.pin);
      expect(html).toContain(run.filename);
      expect(html).toContain(run.generatedAt);
      expect(html).toContain(run.githubHref);
      for (const category of BENCHMARK_CATEGORIES) {
        expect(html).toContain(formatCategoryCell(run.categories[category]));
      }
    }

    const jsonLd = benchmarkJsonLd(runs);
    expect(jsonLd["@type"]).toBe("WebPage");
    expect(html).toContain("application/ld+json");

    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toContain(`https://www.lastehr.com${BENCHMARK_PATH}`);
  });

  it("points social cards at the /benchmark opengraph-image and twitter-image routes", () => {
    const card = {
      width: 1200,
      height: 630,
      type: "image/png",
      alt: BENCHMARK_OG_ALT,
    };

    expect(benchmarkMetadata.openGraph?.images).toEqual([
      {
        url: "https://www.lastehr.com/benchmark/opengraph-image",
        ...card,
      },
    ]);
    expect(benchmarkMetadata.twitter?.images).toEqual([
      {
        url: "https://www.lastehr.com/benchmark/twitter-image",
        ...card,
      },
    ]);
  });
});
