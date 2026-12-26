import type { Observation } from "@medplum/fhirtypes";

import {
  applyVendorProfile,
  EPIC_FLOWSHEET_SYSTEM,
  EPIC_VENDOR_PROFILE,
  ORACLE_VENDOR_PROFILE,
  type VendorWriteContext,
  VendorWriteError,
  type VendorWriteHints,
} from "../../packages/mcp/src/sandbox-profile";
import { assessSmartAuth, sandboxFlagOn, type SmartAuthEnv } from "./smart-config";
import { codeObservation, LOINC_SYSTEM, UCUM_SYSTEM } from "./vitals";

// Shape the approval preview with the same rules the standalone server applies.
export * from "../../packages/mcp/src/sandbox-profile";

export function vendorWritePrompt(
  vendor: VendorWriteContext | null,
): string | undefined {
  if (!vendor) return undefined;
  if (vendor.profile.id === "epic") {
    return [
      "Epic sandbox write profile: record_observation is the write this sandbox accepts. The approval card shows the body that will be posted, including an Epic flowsheet code plus the LOINC code.",
      "An Encounter reference is required. Pass encounter as an Encounter id, or omit it when a deployment default is set.",
      vendor.encounter
        ? `Deployment encounter: ${vendor.encounter}.`
        : "No deployment encounter is set; pass encounter or the card refuses the write.",
      "Notes, tasks, and unmapped LOINC vitals are refused before approval.",
      "This sandbox does not support delete. An approved observation stays on the sandbox.",
    ].join(" ");
  }
  return [
    "Oracle Health sandbox write profile: record_observation is the write this sandbox accepts. The performer must be a Practitioner with the legal-authenticator (LA) function. The card shows that extension.",
    vendor.performer
      ? `Deployment performer: ${vendor.performer}.`
      : "No deployment performer is set; pass performer or the card refuses the write.",
    "Only allowlisted vital codes are sent. LOINC 8331-1 (oral temperature) is accepted. LOINC 8867-4 was rejected by the sandbox with HTTP 422 and is refused here.",
    "This sandbox does not support delete. An approved observation stays on the sandbox.",
  ].join(" ");
}

export function publicVendorWriteContext(
  env: SmartAuthEnv = process.env,
): VendorWriteContext | null {
  if (!sandboxFlagOn(env)) return null;
  const backend = env.FHIR_BACKEND?.trim();
  const encounter = env.LASTEHR_ENCOUNTER?.trim() || undefined;
  const performer = env.LASTEHR_PERFORMER?.trim() || undefined;
  if (backend === "epic" && assessSmartAuth(env, "epic").state === "ready") {
    return { profile: EPIC_VENDOR_PROFILE, encounter, performer };
  }
  if (
    backend === "oracle-health" &&
    assessSmartAuth(env, "oracle").state === "ready"
  ) {
    return { profile: ORACLE_VENDOR_PROFILE, encounter, performer };
  }
  return null;
}

export type ObservationApproval = {
  fields: { label: string; value: string }[];
  preview?: unknown;
  blocked?: string;
};

/**
 * The approval card's observation body. Same profile the write tool applies
 * after approval, so the reviewer sees the codings, encounter, and performer
 * that will be posted. A refusal blocks the approve button.
 */
export function buildObservationApproval(input: {
  patientId: string;
  label: string;
  value: number;
  unit: string;
  encounter?: string;
  performer?: string;
  vendor: VendorWriteContext | null;
}): ObservationApproval {
  const coded = codeObservation(input.label, input.unit);
  const baseFields = [
    { label: "Patient", value: `Patient/${input.patientId}` },
    { label: "Label", value: input.label },
    { label: "Value", value: `${input.value} ${input.unit}` },
  ];
  const draft: Observation = {
    resourceType: "Observation",
    status: "final",
    code: coded.code,
    ...(coded.category ? { category: coded.category } : {}),
    subject: { reference: `Patient/${input.patientId}` },
    effectiveDateTime: "<server time when approved>",
    valueQuantity: {
      value: input.value,
      unit: input.unit,
      ...(coded.ucum ? { system: UCUM_SYSTEM, code: coded.ucum } : {}),
    },
    ...(input.encounter ? { encounter: { reference: input.encounter } } : {}),
  };
  const hints: VendorWriteHints = {
    encounter: input.encounter ?? input.vendor?.encounter,
    performer: input.performer ?? input.vendor?.performer,
  };
  try {
    const shaped = applyVendorProfile(
      input.vendor?.profile,
      draft,
      hints,
    ) as Observation;
    const postedUnit = shaped.valueQuantity?.unit ?? input.unit;
    return {
      fields: [
        ...baseFields.slice(0, 2),
        { label: "Value", value: `${input.value} ${postedUnit}` },
        ...codingFields(shaped, postedUnit, coded.ucum),
      ],
      preview: shaped,
    };
  } catch (error) {
    const blocked =
      error instanceof VendorWriteError
        ? error.message
        : "This observation cannot be prepared for the sandbox.";
    return { fields: baseFields, blocked };
  }
}

function codingFields(
  resource: Observation,
  unit: string,
  ucum: string | undefined,
): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = [];
  for (const coding of resource.code?.coding ?? []) {
    if (coding.system === EPIC_FLOWSHEET_SYSTEM) {
      rows.push({
        label: "Code",
        value: `Epic flowsheet ${coding.code} — ${coding.display ?? coding.code}`,
      });
    } else if (coding.system === LOINC_SYSTEM) {
      rows.push({
        label: "Code",
        value: `LOINC ${coding.code}${coding.display ? ` — ${coding.display}` : ""}`,
      });
    }
  }
  if (rows.length === 0) {
    rows.push({
      label: "Code",
      value: `${resource.code?.text ?? "Observation"} (text only — no standard code)`,
    });
  }
  if (resource.encounter?.reference) {
    rows.push({ label: "Encounter", value: resource.encounter.reference });
  }
  const performer = resource.performer?.[0]?.reference;
  if (performer) {
    rows.push({
      label: "Performer",
      value: `${performer} (legal authenticator)`,
    });
  }
  rows.push(
    ucum
      ? { label: "Unit", value: `UCUM ${ucum}` }
      : { label: "Unit", value: `${unit} (no UCUM code — saved as text)` },
  );
  return rows;
}
