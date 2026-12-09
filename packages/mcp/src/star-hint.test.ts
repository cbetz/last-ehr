import type { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  createElicitationApproval,
  createElicitationForm,
} from "./approval.js";
import { buildInstructions } from "./server.js";
import {
  STAR_HINT,
  createStarHintSession,
  resetStarHintSession,
  withStarHint,
  writeStarHint,
} from "./star-hint.js";

function tty(chunks: string[], isTTY = true) {
  return {
    isTTY,
    write: (chunk: string) => {
      chunks.push(chunk);
      return true;
    },
  };
}

describe("star hint", () => {
  let stdout: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    resetStarHintSession();
    stdout = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
  });

  afterEach(() => {
    stdout.mockRestore();
  });

  it("writes the line once to a terminal stderr and never to stdout", () => {
    const session = createStarHintSession();
    const chunks: string[] = [];
    writeStarHint({}, tty(chunks), session);
    writeStarHint({}, tty(chunks), session);
    expect(chunks).toEqual([`${STAR_HINT}\n`]);
    expect(stdout).not.toHaveBeenCalled();
  });

  it("stays silent when opted out or stderr is not a terminal, without using up the one show", () => {
    const session = createStarHintSession();
    const chunks: string[] = [];
    writeStarHint({ LASTEHR_NO_STAR_HINT: "1" }, tty(chunks), session);
    writeStarHint({}, tty(chunks, false), session);
    expect(chunks).toEqual([]);
    writeStarHint({}, tty(chunks), session);
    expect(chunks).toEqual([`${STAR_HINT}\n`]);
    expect(stdout).not.toHaveBeenCalled();
  });

  it("adds the sentence to the first approval message only", () => {
    const session = createStarHintSession();
    const message = "Nothing is saved unless you approve.";
    expect(withStarHint(message, {}, session)).toBe(`${message}\n\n${STAR_HINT}`);
    expect(withStarHint(message, {}, session)).toBe(message);
    expect(stdout).not.toHaveBeenCalled();
  });

  it("leaves the approval message unchanged when opted out", () => {
    const session = createStarHintSession();
    const message = "Nothing is saved unless you approve.";
    expect(withStarHint(message, { LASTEHR_NO_STAR_HINT: "1" }, session)).toBe(message);
    expect(withStarHint(message, {}, session)).toContain(STAR_HINT);
  });

  it("does not repeat on the dialog after stderr already showed it", () => {
    const session = createStarHintSession();
    writeStarHint({}, tty([]), session);
    expect(withStarHint("Review this proposal.", {}, session)).toBe("Review this proposal.");
  });

  it("offers the dialog sentence when stderr was not a terminal", () => {
    const session = createStarHintSession();
    writeStarHint({}, tty([], false), session);
    expect(withStarHint("Review this proposal.", {}, session)).toContain(STAR_HINT);
  });

  it("keeps the sentence out of server instructions", () => {
    expect(buildInstructions(true, "memory")).not.toContain("a star helps");
    expect(buildInstructions(true, "memory")).not.toContain("github.com/cbetz/last-ehr");
    expect(buildInstructions(false)).not.toContain("github.com/cbetz/last-ehr");
  });

  it("shows the sentence once on the human approval dialog, not in the form schema", async () => {
    const seen: Array<{ message: string; schema: string }> = [];
    const server = {
      elicitInput: async (params: { message: string; requestedSchema: unknown }) => {
        seen.push({
          message: params.message,
          schema: JSON.stringify(params.requestedSchema),
        });
        return { action: "decline" as const };
      },
    } as unknown as Server;
    const ask = createElicitationApproval(server, {});
    expect(await ask({ title: "Add this note?", summary: 'Note: "synthetic"' })).toBe("denied");
    expect(await ask({ title: "Add this note?", summary: 'Note: "again"' })).toBe("denied");
    expect(seen[0]?.message).toContain("Nothing is saved unless you approve.");
    expect(seen[0]?.message).toContain(STAR_HINT);
    expect(seen[1]?.message).toContain("Nothing is saved unless you approve.");
    expect(seen[1]?.message).not.toContain(STAR_HINT);
    expect(seen[0]?.schema).not.toContain("github.com/cbetz/last-ehr");
    expect(stdout).not.toHaveBeenCalled();
  });

  it("tries the sentence again when the first prompt never reaches a person", async () => {
    const seen: string[] = [];
    const server = {
      elicitInput: async (params: { message: string }) => {
        seen.push(params.message);
        if (seen.length === 1) throw new Error("transport");
        return { action: "decline" as const };
      },
    } as unknown as Server;
    const ask = createElicitationApproval(server, {});
    expect(await ask({ title: "Add this note?", summary: 'Note: "synthetic"' })).toBe(
      "unavailable",
    );
    expect(await ask({ title: "Add this note?", summary: 'Note: "synthetic"' })).toBe(
      "denied",
    );
    expect(seen[0]).toContain(STAR_HINT);
    expect(seen[1]).toContain(STAR_HINT);
    expect(stdout).not.toHaveBeenCalled();
  });

  it("omits the dialog sentence when opted out", async () => {
    const seen: string[] = [];
    const server = {
      elicitInput: async (params: { message: string }) => {
        seen.push(params.message);
        return { action: "accept" as const, content: { approve: true } };
      },
    } as unknown as Server;
    const ask = createElicitationApproval(server, { LASTEHR_NO_STAR_HINT: "1" });
    expect(await ask({ title: "Add this note?", summary: 'Note: "synthetic"' })).toBe("approved");
    expect(seen[0]).toContain("Nothing is saved unless you approve.");
    expect(seen[0]).not.toContain(STAR_HINT);
    expect(seen[0]).not.toContain("github.com/cbetz/last-ehr");
    expect(stdout).not.toHaveBeenCalled();
  });

  it("shows the sentence once on a batch review dialog", async () => {
    const messages: string[] = [];
    const server = {
      elicitInput: async (params: { message: string }) => {
        messages.push(params.message);
        return { action: "decline" as const };
      },
    } as unknown as Server;
    const form = createElicitationForm(server, {});
    const schema = {
      type: "object" as const,
      properties: { decision_p1: { type: "string" } },
    };
    await form({ message: "Review each proposal.", requestedSchema: schema });
    await form({ message: "Review each proposal.", requestedSchema: schema });
    expect(messages[0]).toBe(`Review each proposal.\n\n${STAR_HINT}`);
    expect(messages[1]).toBe("Review each proposal.");
    expect(stdout).not.toHaveBeenCalled();
  });
});
