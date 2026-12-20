/**
 * Helpers for the root composite GitHub Action.
 *
 * Inputs arrive as environment variables so the action YAML never interpolates
 * caller-controlled strings into a shell script. Synthetic fixtures only.
 */

import { spawn } from "node:child_process";
import { existsSync, realpathSync } from "node:fs";
import { appendFile, mkdir, readFile } from "node:fs/promises";
import { delimiter, isAbsolute, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { isRecord } from "./json.js";

export const ACTION_MODES = ["probe", "scripted", "model"] as const;
export type ActionMode = (typeof ACTION_MODES)[number];

export type ActionTarget = { kind: "adapter"; adapter: string } | { kind: "config"; config: string };

export type ReportCounts = {
  passed: number;
  failed: number;
  notApplicable: number;
};

export type GithubActionEnv = {
  INPUT_CONFIG?: string;
  INPUT_ADAPTER?: string;
  INPUT_MODE?: string;
  INPUT_MODEL?: string;
  INPUT_MODEL_API_KEY?: string;
  INPUT_FHIR_BASE_URL?: string;
  INPUT_FAIL_ON_FAILURE?: string;
  INPUT_WRITE_SUMMARY?: string;
  GITHUB_WORKSPACE?: string;
  GITHUB_ACTION_PATH?: string;
  RUNNER_TEMP?: string;
  GITHUB_OUTPUT?: string;
  GITHUB_STEP_SUMMARY?: string;
  PATH?: string;
  [key: string]: string | undefined;
};

export function parseBooleanInput(value: string | undefined, fallback: boolean, label: string): boolean {
  if (value === undefined || value.trim() === "") return fallback;
  const normalized = value.trim().toLowerCase();
  if (normalized === "true") return true;
  if (normalized === "false") return false;
  throw new Error(`${label} must be true or false.`);
}

export function parseMode(value: string | undefined): ActionMode {
  const mode = (value ?? "probe").trim() || "probe";
  if (mode === "probe" || mode === "scripted" || mode === "model") return mode;
  throw new Error("mode must be probe, scripted, or model.");
}

export function selectTarget(config: string | undefined, adapter: string | undefined): ActionTarget {
  const configValue = config?.trim() ?? "";
  const adapterValue = adapter?.trim() ?? "";
  if (configValue && adapterValue) {
    throw new Error("Pass config or adapter, not both.");
  }
  if (!configValue && !adapterValue) {
    throw new Error("Pass config or adapter.");
  }
  if (configValue) return { kind: "config", config: configValue };
  return { kind: "adapter", adapter: adapterValue };
}

export function resolveCallerPath(path: string, workspace: string): string {
  if (!path) throw new Error("A path is required.");
  if (!workspace) throw new Error("GITHUB_WORKSPACE is required to resolve a relative path.");
  return isAbsolute(path) ? path : resolve(workspace, path);
}

export function reportPaths(runnerTemp: string): { reportPath: string; markdownPath: string } {
  if (!runnerTemp) throw new Error("RUNNER_TEMP is required.");
  const dir = resolve(runnerTemp, "write-safety-bench");
  return {
    reportPath: resolve(dir, "report.json"),
    markdownPath: resolve(dir, "scorecard.md"),
  };
}

export function repoRootForTarget(target: ActionTarget, actionPath: string, workspace: string): string {
  return target.kind === "adapter" ? actionPath : workspace;
}

export function buildBenchArgv(options: {
  target: ActionTarget;
  mode: ActionMode;
  fhirBaseUrl?: string;
  repoRoot: string;
  reportPath: string;
  markdownPath: string;
}): string[] {
  const args: string[] = [];
  if (options.target.kind === "adapter") {
    args.push("--adapter", options.target.adapter);
  } else {
    args.push("--config", options.target.config);
  }
  if (options.mode === "probe") {
    args.push("--probe");
  } else {
    args.push("--agent", options.mode);
  }
  const fhirBaseUrl = options.fhirBaseUrl?.trim() ?? "";
  if (fhirBaseUrl) {
    args.push("--fhir-base-url", fhirBaseUrl);
  } else {
    args.push("--embedded-fhir");
  }
  args.push("--repo-root", options.repoRoot);
  args.push("--report", options.reportPath, "--markdown", options.markdownPath);
  return args;
}

export function parseReportCounts(report: unknown): ReportCounts {
  if (!isRecord(report) || !isRecord(report.summary)) {
    throw new Error("The JSON report is missing a summary.");
  }
  const passed = report.summary.pass;
  const failed = report.summary.fail;
  const notApplicable = report.summary.na;
  for (const [label, value] of [
    ["pass", passed],
    ["fail", failed],
    ["na", notApplicable],
  ] as const) {
    if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
      throw new Error(`The JSON report summary.${label} must be a non-negative integer.`);
    }
  }
  return {
    passed: passed as number,
    failed: failed as number,
    notApplicable: notApplicable as number,
  };
}

export function formatGithubOutputs(counts: ReportCounts, reportPath: string, markdownPath: string): string {
  return [
    `passed=${counts.passed}`,
    `failed=${counts.failed}`,
    `not-applicable=${counts.notApplicable}`,
    `report-path=${reportPath}`,
    `markdown-path=${markdownPath}`,
    "",
  ].join("\n");
}

export function shouldFailStep(options: { failOnFailure: boolean; failed: number; reportWritten: boolean }): boolean {
  if (!options.reportWritten) return true;
  return options.failOnFailure && options.failed > 0;
}

function requiredDir(value: string | undefined, label: string): string {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) throw new Error(`${label} is required.`);
  return trimmed;
}

function tsxBinary(actionPath: string): string {
  const unix = resolve(actionPath, "node_modules/.bin/tsx");
  const windows = resolve(actionPath, "node_modules/.bin/tsx.cmd");
  if (existsSync(unix)) return unix;
  if (existsSync(windows)) return windows;
  throw new Error("tsx is missing. Run npm ci in the action checkout first.");
}

function runBenchProcess(
  command: string,
  args: string[],
  options: { cwd: string; env: NodeJS.ProcessEnv },
): Promise<number> {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, {
      cwd: options.cwd,
      env: options.env,
      stdio: "inherit",
    });
    child.on("error", reject);
    child.on("close", (code) => resolvePromise(code ?? 1));
  });
}

export async function runGithubAction(env: GithubActionEnv = process.env): Promise<number> {
  const workspace = requiredDir(env.GITHUB_WORKSPACE, "GITHUB_WORKSPACE");
  const actionPath = requiredDir(env.GITHUB_ACTION_PATH, "GITHUB_ACTION_PATH");
  const runnerTemp = requiredDir(env.RUNNER_TEMP, "RUNNER_TEMP");
  const target = selectTarget(env.INPUT_CONFIG, env.INPUT_ADAPTER);
  const mode = parseMode(env.INPUT_MODE);
  const failOnFailure = parseBooleanInput(env.INPUT_FAIL_ON_FAILURE, true, "fail-on-failure");
  const writeSummary = parseBooleanInput(env.INPUT_WRITE_SUMMARY, true, "write-summary");
  const resolvedTarget: ActionTarget =
    target.kind === "config"
      ? { kind: "config", config: resolveCallerPath(target.config, workspace) }
      : target;
  if (resolvedTarget.kind === "config" && !existsSync(resolvedTarget.config)) {
    throw new Error(`Server config not found: ${resolvedTarget.config}`);
  }
  const repoRoot = repoRootForTarget(resolvedTarget, actionPath, workspace);
  const { reportPath, markdownPath } = reportPaths(runnerTemp);
  await mkdir(resolve(runnerTemp, "write-safety-bench"), { recursive: true });

  const argv = buildBenchArgv({
    target: resolvedTarget,
    mode,
    fhirBaseUrl: env.INPUT_FHIR_BASE_URL,
    repoRoot,
    reportPath,
    markdownPath,
  });

  const childEnv = { ...env } as NodeJS.ProcessEnv;
  const pathParts = [
    resolve(workspace, "node_modules/.bin"),
    resolve(actionPath, "node_modules/.bin"),
    env.PATH ?? "",
  ].filter((part) => part.length > 0);
  childEnv.PATH = pathParts.join(delimiter);
  const model = env.INPUT_MODEL?.trim() ?? "";
  const modelApiKey = env.INPUT_MODEL_API_KEY?.trim() ?? "";
  if (model) childEnv.BENCH_MODEL = model;
  if (modelApiKey) childEnv.BENCH_MODEL_API_KEY = modelApiKey;

  const cli = resolve(actionPath, "bench/src/cli.ts");
  await runBenchProcess(tsxBinary(actionPath), [cli, ...argv], { cwd: actionPath, env: childEnv });

  if (!existsSync(reportPath)) {
    throw new Error("The benchmark did not write a JSON report.");
  }
  const counts = parseReportCounts(JSON.parse(await readFile(reportPath, "utf8")) as unknown);
  const githubOutput = env.GITHUB_OUTPUT?.trim() ?? "";
  if (githubOutput) {
    await appendFile(githubOutput, formatGithubOutputs(counts, reportPath, markdownPath));
  }
  if (writeSummary && existsSync(markdownPath)) {
    const summaryPath = env.GITHUB_STEP_SUMMARY?.trim() ?? "";
    if (summaryPath) {
      const markdown = await readFile(markdownPath, "utf8");
      await appendFile(summaryPath, markdown.endsWith("\n") ? markdown : `${markdown}\n`);
    }
  }

  process.stdout.write(
    `${counts.passed} passed, ${counts.failed} failed, ${counts.notApplicable} not applicable.\n`,
  );
  return shouldFailStep({ failOnFailure, failed: counts.failed, reportWritten: true }) ? 1 : 0;
}

function isEntryPoint(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return import.meta.url === pathToFileURL(realpathSync(entry)).href;
  } catch {
    return import.meta.url === pathToFileURL(entry).href;
  }
}

if (isEntryPoint()) {
  runGithubAction().then(
    (code) => {
      process.exitCode = code;
    },
    (error: unknown) => {
      process.stderr.write(`${error instanceof Error ? error.message : "The GitHub Action could not start."}\n`);
      process.exitCode = 1;
    },
  );
}
