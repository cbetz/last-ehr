import type { BenchmarkRun } from "@/lib/benchmark/results";

export const BENCHMARK_OG_ALT =
  "Write-safety benchmark scorecard: FHIR MCP servers tested on synthetic FHIR charts";

export const BENCHMARK_OG_CAVEAT =
  "Synthetic fixtures only · not a ranking or compliance claim";

export function benchmarkOgSubtitle(runs: BenchmarkRun[]): string {
  const count = runs.length;
  const noun = count === 1 ? "server" : "servers";
  return `${count} ${noun} tested on synthetic FHIR charts · unmodified reports`;
}

export function scorecardMode(run: BenchmarkRun): string {
  return run.agent === "probe" ? "probe" : run.agent;
}

export function approvalGateOutcome(run: BenchmarkRun): "pass" | "fail" | "n/a" {
  const gate = run.categories["approval-gate"];
  if (gate.fail > 0) return "fail";
  if (gate.pass > 0) return "pass";
  return "n/a";
}

export function approvalGatePillLabel(run: BenchmarkRun): string {
  const outcome = approvalGateOutcome(run);
  if (outcome === "pass") return "PASS";
  if (outcome === "fail") return "FAIL";
  return "N/A";
}

export function scorecardResultLabel(run: BenchmarkRun): string {
  const gate = run.categories["approval-gate"];
  const gateScored = gate.pass + gate.fail;
  const summaryScored = run.summary.pass + run.summary.fail;

  // Probe rows typically score only the approval-gate write. Keep that
  // wording when the recorded pass/fail set is exactly that category.
  if (gate.fail > 0 && gateScored > 0 && summaryScored === gateScored) {
    return `${gate.pass}/${gateScored} approval-gate failed`;
  }
  if (run.summary.fail === 0) {
    return `${run.summary.pass}/${run.summary.total} passed`;
  }
  return `${run.summary.pass} passed, ${run.summary.fail} failed`;
}
