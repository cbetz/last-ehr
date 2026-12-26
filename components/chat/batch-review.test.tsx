import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { BatchReview } from "@/components/chat/batch-review";
import { ConfirmWrite } from "@/components/chat/confirm-write";
import {
  decisionsForSubmit,
  declineAllChoices,
  pendingWritesInLastMessage,
  splitPendingParts,
} from "@/components/chat/pending-writes";
import { EPIC_VENDOR_PROFILE } from "@/lib/fhir/vendor-profile";
import { NO_CITED_EVIDENCE } from "@/packages/mcp/src/proposal-evidence";

const note = {
  type: "tool-add_note",
  state: "approval-requested",
  toolCallId: "call-note",
  approval: { id: "approval-note" },
  input: { patientId: "maria", text: "Heart rate reviewed." },
};
const task = {
  type: "tool-create_task",
  state: "approval-requested",
  toolCallId: "call-task",
  approval: { id: "approval-task" },
  input: { patientId: "maria", description: "Reassess asthma." },
};
const otherPatient = {
  type: "tool-add_note",
  state: "approval-requested",
  toolCallId: "call-other",
  approval: { id: "approval-other" },
  input: { patientId: "john", text: "Left unset." },
};

const observation = {
  type: "tool-record_observation",
  state: "approval-requested",
  toolCallId: "call-pulse",
  approval: { id: "approval-pulse" },
  input: { patientId: "maria", label: "Heart rate", value: 88, unit: "bpm" },
};

const correction = {
  type: "tool-record_superseding_observation",
  state: "approval-requested",
  toolCallId: "call-correction",
  approval: { id: "approval-correction" },
  input: { patientId: "maria", supersedes: "pulse-1", value: 82, unit: "bpm" },
};

describe("write previews", () => {
  it("keeps the selected patient, corrected record and evidence with each decision", () => {
    const [pulse, replacement] = pendingWritesInLastMessage(
      [{ role: "assistant", parts: [observation, correction] }],
      null,
      (_, id) => id === correction.toolCallId
        ? { cited: [{ reference: "Observation/pulse-1" }] }
        : { cited: [] },
    );
    expect(pulse).toMatchObject({
      approvalId: observation.approval.id,
      tool: "record_observation",
      evidence: { cited: [] },
      preview: {
        subject: { reference: "Patient/maria" },
        valueQuantity: { value: 88, unit: "bpm", code: "/min" },
      },
    });
    expect(replacement).toMatchObject({
      approvalId: correction.approval.id,
      tool: "record_superseding_observation",
      evidence: { cited: [{ reference: "Observation/pulse-1" }] },
      preview: {
        valueQuantity: { value: 82, unit: "bpm" },
        extension: [{ valueReference: { reference: "Observation/pulse-1" } }],
      },
    });
    const html = renderToStaticMarkup(
      <ConfirmWrite {...replacement} onApprove={() => {}} onCancel={() => {}} />,
    );
    expect(html).toContain("Observation/pulse-1");
    expect(html).toContain("82 bpm");
    expect(html).toContain("earlier entry stays on the chart");
  });

  it("hides approval for unsupported sandbox writes in either view", () => {
    const items = pendingWritesInLastMessage(
      [{ role: "assistant", parts: [note, task, correction, observation] }],
      { profile: EPIC_VENDOR_PROFILE },
      () => undefined,
    );
    // Epic also requires an encounter for the otherwise supported observation.
    expect(items).toHaveLength(4);
    for (const item of items) {
      expect(item.blocked).toBeTruthy();
      expect(item.preview).toBeUndefined();
      const html = renderToStaticMarkup(
        <ConfirmWrite {...item} onApprove={() => {}} onCancel={() => {}} />,
      );
      expect(html).not.toContain("Approve");
    }
    const batch = renderToStaticMarkup(<BatchReview items={items} onSubmit={() => {}} />);
    expect(batch).not.toContain("Approve");
  });
});

describe("batch review decisions", () => {
  const items = pendingWritesInLastMessage(
    [{ role: "assistant", parts: [note, task, otherPatient] }],
    null,
    () => ({ cited: [], sessionReads: [] }),
  );

  it("submits only the proposals the reviewer decided", () => {
    const chosen = decisionsForSubmit(items, {
      "approval-note": "approve",
      "approval-task": "decline",
    });
    expect(chosen).toEqual([
      { approvalId: "approval-note", tool: "add_note", approved: true },
      { approvalId: "approval-task", tool: "create_task", approved: false },
    ]);
    const { kept, parked } = splitPendingParts(
      [note, task, otherPatient],
      new Set(chosen.map((item) => item.approvalId)),
    );
    expect(kept).toEqual([note, task]);
    expect(parked).toEqual([otherPatient]);
  });

  it("decline-all marks every item and does not invent an approve-all", () => {
    expect(declineAllChoices(items.map((item) => item.approvalId))).toEqual({
      "approval-note": "decline",
      "approval-task": "decline",
      "approval-other": "decline",
    });
    expect(decisionsForSubmit).not.toHaveProperty("approveAll");
  });

  it("renders each diff and citation flag with per-item controls and no approve-all", () => {
    const html = renderToStaticMarkup(
      createElement(BatchReview, { items, onSubmit: () => {} }),
    );
    expect(html).toContain("Review each proposal");
    expect(html).toContain("Patient/maria");
    expect(html).toContain("Patient/john");
    expect(html).toContain("Heart rate reviewed.");
    expect(html).toContain("Proposed change");
    expect(html).toContain(NO_CITED_EVIDENCE);
    expect(html).toContain("Decline all");
    expect(html).toContain("Submit decisions");
    expect(html.toLowerCase()).not.toContain("approve all");
    expect(html.match(/Approve/g)?.length).toBe(items.length);
  });

  it("leaves a single pending proposal on its own card", () => {
    const one = pendingWritesInLastMessage(
      [{ role: "assistant", parts: [note] }],
      null,
      () => ({ cited: [] }),
    );
    expect(one).toHaveLength(1);
    expect(one.length >= 2).toBe(false);
  });
});
