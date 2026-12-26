/**
 * Coverage figures for the homepage. lib/coverage.test.ts checks the chart
 * section count against the server and the US Core totals for consistency.
 *
 * docs/fhir-coverage.md stays the source of truth for the US Core numbers, and
 * it shows the method: US Core 9.0.0, 56 profiles over 27 distinct resource
 * types, counted from the published profile list, generated 2026-05-31.
 */

/** The US Core version the count runs against. */
export const US_CORE_VERSION = "9.0.0";

/** Distinct readable resource types in that version of US Core. */
export const US_CORE_READABLE_TYPES = 27;

/** How many of those types the agent can read today. */
export const US_CORE_TYPES_COVERED = 25;

/** The 2 remaining types, both blocked on data shape rather than mechanism. */
export const US_CORE_TYPES_REMAINING = ["Medication", "PractitionerRole"];

/**
 * Patient-scoped chart sections read_chart_section accepts. Pinned to the
 * reader's own enum by lib/coverage.test.ts, so a new section updates the
 * published number or fails CI.
 */
export const CHART_SECTION_COUNT = 23;
