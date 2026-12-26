import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Last EHR: AI tools for FHIR patient charts";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 64,
          background: "#faf9f5",
          color: "#101832",
          border: "18px solid #faf9f5",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "1px solid #d4d6df",
            paddingBottom: 22,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {/* The last-chevron brand mark (see components/brand-mark.tsx). */}
            <svg
              width="38"
              height="38"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#193ede"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m7 18 6-6-6-6" />
              <path d="M17 6v12" />
            </svg>
            <div style={{ display: "flex", fontSize: 28, fontWeight: 700 }}>
              Last EHR
            </div>
          </div>
          <div style={{ display: "flex", fontSize: 16, color: "#545d76", letterSpacing: 1.5 }}>
            OPEN SOURCE · ALPHA
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", maxWidth: 960 }}>
          <div style={{ display: "flex", fontSize: 72, fontWeight: 700, lineHeight: 1, letterSpacing: -3 }}>
            You decide what
          </div>
          <div style={{ display: "flex", marginTop: 8, fontSize: 72, fontWeight: 700, lineHeight: 1, letterSpacing: -3, color: "#193ede" }}>
            goes in the chart.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid #d4d6df",
            paddingTop: 22,
            color: "#545d76",
            fontSize: 22,
          }}
        >
          <span>AI tools for FHIR patient charts</span>
          <span style={{ color: "#193ede" }}>lastehr.com</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
