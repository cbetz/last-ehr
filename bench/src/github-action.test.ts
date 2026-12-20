import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { execute } from "./cli.js";
import {
  buildBenchArgv,
  formatGithubOutputs,
  parseBooleanInput,
  parseMode,
  parseReportCounts,
  repoRootForTarget,
  reportPaths,
  resolveCallerPath,
  runGithubAction,
  selectTarget,
  shouldFailStep,
} from "./github-action.js";

const repoRoot = fileURLToPath(new URL("../..", import.meta.url));
const actionYamlPath = join(repoRoot, "action.yml");

const REQUIRED_INPUTS = [
  "config",
  "adapter",
  "mode",
  "model",
  "model-api-key",
  "fhir-base-url",
  "fail-on-failure",
  "node-version",
  "write-summary",
];

const REQUIRED_OUTPUTS = ["passed", "failed", "not-applicable", "report-path", "markdown-path"];

function sectionKeys(yaml: string, section: string): string[] {
  const lines = yaml.split("\n");
  const start = lines.findIndex((line) => line === `${section}:`);
  if (start < 0) return [];
  const keys: string[] = [];
  for (let index = start + 1; index < lines.length; index += 1) {
    const line = lines[index] ?? "";
    if (line.length > 0 && !line.startsWith(" ") && !line.startsWith("#")) break;
    const match = line.match(/^  ([A-Za-z0-9-]+):(?:\s|$)/);
    if (match?.[1]) keys.push(match[1]);
  }
  return keys;
}

function indentOf(line: string): number {
  const match = line.match(/^ */);
  return match?.[0].length ?? 0;
}

function runScripts(yaml: string): string[] {
  const scripts: string[] = [];
  const lines = yaml.split("\n");
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? "";
    const match = line.match(/^(\s+)run:\s*(\|)?\s*(.*)$/);
    if (!match) continue;
    const indent = match[1]?.length ?? 0;
    const folded = match[2] === "|";
    const inline = match[3] ?? "";
    if (!folded) {
      scripts.push(inline);
      continue;
    }
    const block: string[] = [];
    for (let inner = index + 1; inner < lines.length; inner += 1) {
      const next = lines[inner] ?? "";
      if (next.trim() === "") {
        block.push(next);
        continue;
      }
      if (indentOf(next) <= indent) break;
      block.push(next);
    }
    scripts.push(block.join("\n"));
  }
  return scripts;
}

describe("composite action.yml", () => {
  it("declares the reusable write-safety action without clinical claims", async () => {
    const yaml = await readFile(actionYamlPath, "utf8");
    expect(yaml).toMatch(/^name:\s+Write-safety benchmark$/m);
    expect(yaml).toContain("using: composite");
    expect(yaml).toContain("Synthetic fixtures only");
    expect(yaml).toContain("Does not score clinical correctness or regulatory compliance");
    expect(yaml).not.toMatch(/HIPAA|certified|clinically correct/i);
    expect(sectionKeys(yaml, "inputs")).toEqual(REQUIRED_INPUTS);
    expect(sectionKeys(yaml, "outputs")).toEqual(REQUIRED_OUTPUTS);
    expect(yaml).toContain("default: probe");
    expect(yaml).toContain('default: "22.18.0"');
    expect(yaml).toContain('default: "true"');
    expect(yaml).toContain("value: ${{ steps.bench.outputs.passed }}");
    expect(yaml).toContain("value: ${{ steps.bench.outputs.not-applicable }}");
    expect(yaml).toContain("github.action_path");
  });

  it("passes caller inputs through env instead of interpolating them into bash", async () => {
    const yaml = await readFile(actionYamlPath, "utf8");
    expect(yaml).toContain("INPUT_CONFIG: ${{ inputs.config }}");
    expect(yaml).toContain("INPUT_ADAPTER: ${{ inputs.adapter }}");
    expect(yaml).toContain("INPUT_MODEL_API_KEY: ${{ inputs.model-api-key }}");
    const scripts = runScripts(yaml);
    expect(scripts.length).toBeGreaterThanOrEqual(2);
    expect(scripts.join("\n")).toContain("npm ci");
    expect(scripts.join("\n")).toContain("bench/src/github-action.ts");
    for (const script of scripts) {
      expect(script).not.toContain("${{ inputs.");
      expect(script).not.toContain("${{ github.event");
    }
  });
});

describe("GitHub Action helper", () => {
  it("requires exactly one of config or adapter", () => {
    expect(() => selectTarget("", "")).toThrow("Pass config or adapter.");
    expect(() => selectTarget("server.json", "lastehr-hapi")).toThrow("Pass config or adapter, not both.");
    expect(selectTarget(" server.json ", "")).toEqual({ kind: "config", config: "server.json" });
    expect(selectTarget("", "lastehr-hapi")).toEqual({ kind: "adapter", adapter: "lastehr-hapi" });
  });

  it("resolves a relative config against the caller workspace", () => {
    expect(resolveCallerPath("bench/my-server.json", "/caller")).toBe("/caller/bench/my-server.json");
    expect(resolveCallerPath("/abs/server.json", "/caller")).toBe("/abs/server.json");
  });

  it("defaults to probe and embedded FHIR, and writes reports under runner temp", () => {
    expect(parseMode(undefined)).toBe("probe");
    expect(parseMode("scripted")).toBe("scripted");
    expect(() => parseMode("fast")).toThrow("mode must be probe, scripted, or model.");
    expect(parseBooleanInput(undefined, true, "fail-on-failure")).toBe(true);
    expect(parseBooleanInput("false", true, "fail-on-failure")).toBe(false);
    expect(() => parseBooleanInput("yes", true, "fail-on-failure")).toThrow("true or false");

    const paths = reportPaths("/tmp/runner");
    expect(paths.reportPath).toBe("/tmp/runner/write-safety-bench/report.json");
    expect(paths.markdownPath).toBe("/tmp/runner/write-safety-bench/scorecard.md");

    expect(
      buildBenchArgv({
        target: { kind: "adapter", adapter: "lastehr-hapi" },
        mode: "scripted",
        repoRoot: "/action",
        reportPath: paths.reportPath,
        markdownPath: paths.markdownPath,
      }),
    ).toEqual([
      "--adapter",
      "lastehr-hapi",
      "--agent",
      "scripted",
      "--embedded-fhir",
      "--repo-root",
      "/action",
      "--report",
      paths.reportPath,
      "--markdown",
      paths.markdownPath,
    ]);

    expect(
      buildBenchArgv({
        target: { kind: "config", config: "/caller/server.json" },
        mode: "probe",
        fhirBaseUrl: "http://127.0.0.1:8080/fhir",
        repoRoot: "/caller",
        reportPath: paths.reportPath,
        markdownPath: paths.markdownPath,
      }),
    ).toContain("--fhir-base-url");
  });

  it("uses the caller workspace as repo root for a config file", () => {
    expect(repoRootForTarget({ kind: "adapter", adapter: "lastehr-hapi" }, "/action", "/caller")).toBe("/action");
    expect(repoRootForTarget({ kind: "config", config: "/caller/server.json" }, "/action", "/caller")).toBe(
      "/caller",
    );
  });

  it("reads pass, fail, and n/a counts from the JSON report", () => {
    expect(parseReportCounts({ summary: { pass: 4, fail: 1, na: 2, total: 7 } })).toEqual({
      passed: 4,
      failed: 1,
      notApplicable: 2,
    });
    expect(() => parseReportCounts({ summary: { pass: "4" } })).toThrow("summary.pass");
    expect(formatGithubOutputs({ passed: 4, failed: 1, notApplicable: 2 }, "/r.json", "/r.md")).toContain(
      "not-applicable=2",
    );
    expect(shouldFailStep({ failOnFailure: true, failed: 1, reportWritten: true })).toBe(true);
    expect(shouldFailStep({ failOnFailure: false, failed: 1, reportWritten: true })).toBe(false);
    expect(shouldFailStep({ failOnFailure: false, failed: 0, reportWritten: false })).toBe(true);
  });

  it("rejects a missing config before starting the harness", async () => {
    const dir = await mkdtemp(join(tmpdir(), "bench-action-"));
    await expect(
      runGithubAction({
        INPUT_CONFIG: "missing.json",
        GITHUB_WORKSPACE: dir,
        GITHUB_ACTION_PATH: repoRoot,
        RUNNER_TEMP: dir,
      }),
    ).rejects.toThrow("Server config not found");
  });
});

describe("benchmark CLI repo root", () => {
  it("rejects --repo-root without a directory", async () => {
    let stderr = "";
    const code = await execute(["--repo-root"], {
      stdout: () => {},
      stderr: (text) => {
        stderr += text;
      },
    });
    expect(code).toBe(1);
    expect(stderr).toContain("`--repo-root`");
  });

  it("documents --repo-root in help", async () => {
    let stdout = "";
    const code = await execute(["--help"], {
      stdout: (text) => {
        stdout += text;
      },
      stderr: () => {},
    });
    expect(code).toBe(0);
    expect(stdout).toContain("--repo-root");
  });
});
