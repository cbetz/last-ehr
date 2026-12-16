import { randomUUID } from "node:crypto";

import type { Resource } from "@medplum/fhirtypes";

import { ORACLE_OPEN_SANDBOX_BASE_URL } from "./sandbox-config.js";

/**
 * Synthetic patients that returned data on the public open sandbox.
 * Checked 2026-12-16 against fhir-open.cerner.com tenant
 * ec2458f2-1e24-41c8-b71b-0e701af7583d: GET Patient/12742400 (Tim Peters)
 * and GET Patient/12724066 (Nancy Patchtest2) were HTTP 200, and name
 * search for Peters and Patchtest included those ids. Do not invent ids.
 */
export const ORACLE_OPEN_SANDBOX_PATIENTS = [
  { id: "12742400", name: "Tim Peters" },
  { id: "12724066", name: "Nancy Patchtest2" },
] as const;

export function oracleOpenPatientList(): string {
  return ORACLE_OPEN_SANDBOX_PATIENTS.map(
    (patient) => `Patient/${patient.id} (${patient.name})`,
  ).join(" and ");
}

export const ORACLE_OPEN_INSTRUCTIONS =
  `This server reads Oracle Health's public open sandbox at ${ORACLE_OPEN_SANDBOX_BASE_URL}. No token is sent. Records there are synthetic sandbox data. Known patients that return data: ${oracleOpenPatientList()}. The sandbox is read-only. An approved write is staged and diffed against what would be sent. It is not posted.`;

export const ORACLE_OPEN_TOOL_NOTE =
  `Oracle Health public open sandbox (read-only, synthetic records, no token). Known patients: ${oracleOpenPatientList()}. An approved write is staged and not posted.`;

export const ORACLE_OPEN_WRITE_NOTICE =
  "Oracle Health's public open sandbox is read-only. This approved write was staged and diffed against what would be sent. Nothing was posted.";

export const ORACLE_OPEN_RATE_LIMITED =
  "Oracle Health's public open sandbox is rate limited. Try again later. Nothing was written.";

export const ORACLE_OPEN_UNAVAILABLE =
  "Oracle Health's public open sandbox is unavailable. Try again later. Nothing was written.";

export const ORACLE_OPEN_UNREACHABLE =
  "Oracle Health's public open sandbox could not be reached. Try again later. Nothing was written.";

export function appendOracleOpenToolNote(description: string): string {
  if (description.includes("public open sandbox")) return description;
  return `${description} ${ORACLE_OPEN_TOOL_NOTE}`;
}

/** Static text only. The response body stays out of the message. */
export function oracleOpenHttpMessage(status: number): string {
  if (status === 429) return ORACLE_OPEN_RATE_LIMITED;
  if (status === 502 || status === 503 || status === 504) return ORACLE_OPEN_UNAVAILABLE;
  if (status >= 300 && status < 400) {
    return "Oracle Health's public open sandbox returned a redirect, which was refused. Nothing was written.";
  }
  return `Oracle Health's public open sandbox returned HTTP ${status}. Nothing was written.`;
}

/**
 * Network, timeout, and abort failures. The original message can quote a
 * URL or a cause chain, so the caller substitutes a static sentence.
 */
export function oracleOpenTransportMessage(error: unknown): string | undefined {
  if (!(error instanceof Error)) return undefined;
  if (error.name === "AbortError" || error.name === "TimeoutError") {
    return ORACLE_OPEN_UNREACHABLE;
  }
  if (error.name === "TypeError" && /fetch|network/i.test(error.message)) {
    return ORACLE_OPEN_UNREACHABLE;
  }
  return undefined;
}

const MAX_DIFF_CHARS = 12_000;

/** Unified diff of "not on the server" against the resource that would be sent. */
export function diffStagedResource(resource: Resource): string {
  const body = JSON.stringify(resource, null, 2);
  const lines = [
    "--- (not on the FHIR server)",
    `+++ staged ${resource.resourceType} (not written)`,
    ...body.split("\n").map((line) => `+${line}`),
  ];
  let diff = lines.join("\n");
  if (diff.length > MAX_DIFF_CHARS) {
    diff = `${diff.slice(0, MAX_DIFF_CHARS)}\n+… diff truncated`;
  }
  return diff;
}

export function stageOpenSandboxWrite(resource: Resource): {
  stagedId: string;
  resource: Resource;
  diff: string;
} {
  return {
    stagedId: `dry-run-${randomUUID()}`,
    resource,
    diff: diffStagedResource(resource),
  };
}
