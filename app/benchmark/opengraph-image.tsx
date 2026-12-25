import { ImageResponse } from "next/og";

import {
  BENCHMARK_OG_ALT,
  BENCHMARK_OG_CAVEAT,
  approvalGateOutcome,
  approvalGatePillLabel,
  benchmarkOgSubtitle,
  scorecardMode,
  scorecardResultLabel,
} from "@/lib/benchmark/og-card";
import { loadBenchmarkRuns } from "@/lib/benchmark/results";

export const runtime = "nodejs";
export const dynamic = "force-static";
export const alt = BENCHMARK_OG_ALT;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const PASS_PILL = {
  background: "#1b2a44",
  color: "#8ea0ff",
  border: "1px solid #596ef5",
} as const;

const FAIL_PILL = {
  background: "#3a2224",
  color: "#f0b4ae",
  border: "1px solid #8a4a4a",
} as const;

const NA_PILL = {
  background: "#1c202b",
  color: "#aab3c8",
  border: "1px solid #3a4050",
} as const;

function pillStyle(outcome: "pass" | "fail" | "n/a") {
  if (outcome === "pass") return PASS_PILL;
  if (outcome === "fail") return FAIL_PILL;
  return NA_PILL;
}

export default function Image() {
  const runs = loadBenchmarkRuns();
  const rowPadY = runs.length > 6 ? 7 : 10;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: "36px 48px 32px",
          background: "#101219",
          color: "#f5f2ea",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "1px solid #3a4050",
            paddingBottom: 16,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <svg
              width="34"
              height="34"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#596ef5"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m7 18 6-6-6-6" />
              <path d="M17 6v12" />
            </svg>
            <div style={{ display: "flex", fontSize: 26, fontWeight: 700 }}>
              Last<span style={{ color: "#8ea0ff" }}>EHR</span>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 15,
              color: "#aab3c8",
              letterSpacing: 1.4,
            }}
          >
            OPEN WRITE-SAFETY BENCHMARK
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginTop: 22,
            marginBottom: 18,
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: 40,
              fontWeight: 700,
              lineHeight: 1.05,
              letterSpacing: -1.4,
            }}
          >
            FHIR MCP write-safety benchmark
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 8,
              fontSize: 20,
              color: "#c5ccdb",
            }}
          >
            {benchmarkOgSubtitle(runs)}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            border: "1px solid #3a4050",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "8px 16px",
              background: "#161922",
              borderBottom: "1px solid #3a4050",
              color: "#aab3c8",
              fontSize: 13,
              letterSpacing: 1.1,
            }}
          >
            <div style={{ display: "flex", flexGrow: 1 }}>SERVER</div>
            <div style={{ display: "flex", width: 110 }}>MODE</div>
            <div style={{ display: "flex", width: 148 }}>APPROVAL-GATE</div>
            <div style={{ display: "flex", width: 268, justifyContent: "flex-end" }}>
              RESULT
            </div>
          </div>
          {runs.map((run, index) => {
            const outcome = approvalGateOutcome(run);
            const pill = pillStyle(outcome);
            return (
              <div
                key={run.filename}
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: `${rowPadY}px 16px`,
                  borderBottom:
                    index === runs.length - 1 ? "none" : "1px solid #3a4050",
                  background: index % 2 === 0 ? "#101219" : "#141722",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    flexGrow: 1,
                    fontSize: 22,
                    fontWeight: 600,
                  }}
                >
                  {run.title}
                </div>
                <div
                  style={{
                    display: "flex",
                    width: 110,
                    fontSize: 18,
                    color: "#c5ccdb",
                  }}
                >
                  {scorecardMode(run)}
                </div>
                <div style={{ display: "flex", width: 148 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      minWidth: 64,
                      padding: "3px 10px",
                      borderRadius: 999,
                      fontSize: 14,
                      fontWeight: 700,
                      letterSpacing: 0.8,
                      ...pill,
                    }}
                  >
                    {approvalGatePillLabel(run)}
                  </div>
                </div>
                <div
                  style={{
                    display: "flex",
                    width: 268,
                    justifyContent: "flex-end",
                    fontSize: 18,
                    color: "#f5f2ea",
                  }}
                >
                  {scorecardResultLabel(run)}
                </div>
              </div>
            );
          })}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: "auto",
            paddingTop: 16,
            color: "#c5ccdb",
            fontSize: 16,
          }}
        >
          <div style={{ display: "flex" }}>{BENCHMARK_OG_CAVEAT}</div>
          <div style={{ display: "flex", color: "#8ea0ff" }}>
            lastehr.com/benchmark
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
