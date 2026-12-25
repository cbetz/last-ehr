import { describe, expect, it } from "vitest";

import {
  approvalGateOutcome,
  approvalGatePillLabel,
  benchmarkOgSubtitle,
  scorecardMode,
  scorecardResultLabel,
} from "@/lib/benchmark/og-card";
import { loadBenchmarkRuns } from "@/lib/benchmark/results";

describe("benchmark Open Graph scorecard labels", () => {
  it("derives subtitle, mode, pills, and result counts from the recorded runs", () => {
    const runs = loadBenchmarkRuns();

    expect(benchmarkOgSubtitle(runs)).toBe(
      `${runs.length} servers tested on synthetic FHIR charts · unmodified reports`,
    );

    for (const run of runs) {
      expect(scorecardMode(run)).toBe(run.agent === "probe" ? "probe" : run.agent);

      const gate = run.categories["approval-gate"];
      if (gate.fail > 0) {
        expect(approvalGateOutcome(run)).toBe("fail");
        expect(approvalGatePillLabel(run)).toBe("FAIL");
      } else if (gate.pass > 0) {
        expect(approvalGateOutcome(run)).toBe("pass");
        expect(approvalGatePillLabel(run)).toBe("PASS");
      } else {
        expect(approvalGateOutcome(run)).toBe("n/a");
        expect(approvalGatePillLabel(run)).toBe("N/A");
      }

      const label = scorecardResultLabel(run);
      expect(label).not.toMatch(/best|rank|complian/i);
      if (run.summary.fail === 0) {
        expect(label).toBe(`${run.summary.pass}/${run.summary.total} passed`);
      } else if (gate.fail > 0 && run.summary.pass + run.summary.fail === gate.pass + gate.fail) {
        expect(label).toBe(
          `${gate.pass}/${gate.pass + gate.fail} approval-gate failed`,
        );
      }
    }
  });
});
