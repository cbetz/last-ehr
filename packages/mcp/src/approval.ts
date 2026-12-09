import type { Server } from "@modelcontextprotocol/sdk/server/index.js";

import { currentRequestId } from "./request-context.js";
import { releaseStarHint, withStarHint } from "./star-hint.js";

// The reviewable-confirmation protocol for proposal-shaped writes, kept
// behind ONE swappable transport function on purpose: today it rides MCP
// elicitation (spec 2025-06-18, kept in 2025-11-25 — accept/decline/cancel
// with client-rendered UI), and the 2026-07-28 release candidate replaces
// server-initiated elicitation with Multi Round-Trip Requests. The
// accept/decline semantics survive that change; only this file should.
//
// The exchange requests a DECISION, never data: the flat schema is a single
// boolean, which stays inside the spec's rule that elicitation must not
// collect sensitive information. The proposal summary the human reads is
// the same exact-fields rendering the web demo's approval card shows.

export type ApprovalDecision =
  | "approved"
  /** A human saw the proposal and did not approve it. */
  | "denied"
  /** The approval could not be presented at all (capability/transport). */
  | "unavailable";

export type ApprovalRequest = {
  /** Short action title, e.g. "Add this note to the chart?" */
  title: string;
  /** Exact proposed fields, human-readable — what you see is what saves. */
  summary: string;
};

export type RequestApproval = (
  request: ApprovalRequest,
) => Promise<ApprovalDecision>;

/**
 * True when the connected client can render a FORM elicitation — the mode
 * the approval uses. The SDK normalizes a bare `elicitation: {}` capability
 * to `{ form: {} }` at initialization, so checking `form` matches exactly
 * what elicitInput will accept; a URL-mode-only host is NOT approval-capable
 * and must never be offered a write tool.
 */
export function clientSupportsApproval(server: Server): boolean {
  const elicitation = server.getClientCapabilities()?.elicitation as
    | { form?: unknown }
    | undefined;
  return Boolean(elicitation?.form);
}

/**
 * Present the proposal and wait for the human. Only an explicit
 * accept-with-approve commits; a decline, a cancel, or an accept with the
 * box unchecked is a denial, and a transport failure is reported as
 * "unavailable" (the prompt never reached a human). Every non-approved
 * outcome fails closed: the write never fails into saving.
 */
export function createElicitationApproval(
  server: Server,
  env: NodeJS.ProcessEnv = process.env,
): RequestApproval {
  return async ({ title, summary }) => {
    const review = `${title}\n\n${summary}\n\nNothing is saved unless you approve.`;
    // The trailing sentence is for the person reading the dialog. It is not
    // part of the tool result returned after they approve or decline.
    const message = withStarHint(review, env);
    let result;
    try {
      // Tie the prompt to the tools/call it belongs to, so over streamable
      // HTTP it is delivered on that call's own stream and does not depend on
      // the host having opened the optional standalone GET stream.
      const relatedRequestId = currentRequestId();
      result = await server.elicitInput({
        message,
        requestedSchema: {
          type: "object",
          properties: {
            approve: {
              type: "boolean",
              title: "Approve and save?",
              description:
                "Approve to save exactly the fields shown above; anything else saves nothing.",
            },
          },
          required: ["approve"],
        },
      }, relatedRequestId !== undefined ? { relatedRequestId } : undefined);
    } catch {
      // The prompt never reached a human; report that honestly rather than
      // attributing a denial to a reviewer who saw nothing. Give the one
      // sentence back so a later dialog can still show it.
      if (message !== review) releaseStarHint();
      return "unavailable";
    }
    if (result.action !== "accept") return "denied";
    return result.content?.approve === true ? "approved" : "denied";
  };
}

export type ElicitationFormSchema = {
  type: "object";
  properties: Record<string, Record<string, unknown>>;
  required?: string[];
  additionalProperties?: boolean;
};

export type ElicitationFormResult =
  | { action: "accept"; content: Record<string, unknown> }
  | { action: "denied" }
  | { action: "unavailable" };

export type RequestElicitationForm = (input: {
  message: string;
  requestedSchema: ElicitationFormSchema;
}) => Promise<ElicitationFormResult>;

/**
 * Same transport as a single approval, with a caller-built form. Used for
 * batch review, where each pending proposal has its own field. A decline,
 * a cancel, or a transport failure returns no content: the caller must not
 * treat that as a decision on the items.
 */
export function createElicitationForm(
  server: Server,
  env: NodeJS.ProcessEnv = process.env,
): RequestElicitationForm {
  return async ({ message, requestedSchema }) => {
    const dialog = withStarHint(message, env);
    let result;
    try {
      const relatedRequestId = currentRequestId();
      result = await server.elicitInput(
        {
          message: dialog,
          requestedSchema,
        } as Parameters<Server["elicitInput"]>[0],
        relatedRequestId !== undefined ? { relatedRequestId } : undefined,
      );
    } catch {
      if (dialog !== message) releaseStarHint();
      return { action: "unavailable" };
    }
    if (result.action !== "accept") return { action: "denied" };
    const content = result.content;
    if (!content || typeof content !== "object" || Array.isArray(content)) {
      return { action: "accept", content: {} };
    }
    return { action: "accept", content: { ...content } };
  };
}
