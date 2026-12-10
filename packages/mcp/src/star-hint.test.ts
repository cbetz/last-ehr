import type { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  createElicitationApproval,
  createElicitationForm,
} from "./approval.js";
import { buildInstructions } from "./server.js";
import { STAR_HINT, resetStarHintSession, writeStarHint } from "./star-hint.js";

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
    const chunks: string[] = [];
    writeStarHint({}, tty(chunks));
    writeStarHint({}, tty(chunks));
    expect(chunks).toEqual([`${STAR_HINT}\n`]);
    expect(stdout).not.toHaveBeenCalled();
  });

  it("stays silent when opted out or stderr is not a terminal, without using up the one show", () => {
    const chunks: string[] = [];
    writeStarHint({ LASTEHR_NO_STAR_HINT: "1" }, tty(chunks));
    writeStarHint({}, tty(chunks, false));
    expect(chunks).toEqual([]);
    writeStarHint({}, tty(chunks));
    expect(chunks).toEqual([`${STAR_HINT}\n`]);
    expect(stdout).not.toHaveBeenCalled();
  });

  it("keeps the sentence out of server instructions", () => {
    expect(buildInstructions(true, "memory")).not.toContain("a star helps");
    expect(buildInstructions(true, "memory")).not.toContain("github.com/cbetz/last-ehr");
    expect(buildInstructions(false)).not.toContain("github.com/cbetz/last-ehr");
  });

  it("never puts the sentence on a single approval dialog", async () => {
    const seen: Array<{ message: string; schema: string }> = [];
    let calls = 0;
    const server = {
      elicitInput: async (params: { message: string; requestedSchema: unknown }) => {
        seen.push({
          message: params.message,
          schema: JSON.stringify(params.requestedSchema),
        });
        calls += 1;
        if (calls === 1) throw new Error("transport");
        return { action: "decline" as const };
      },
    } as unknown as Server;
    // Piped stderr is the MCP-client case. A terminal write is the other.
    // Neither path may hand the sentence to the dialog.
    writeStarHint({}, tty([], false));
    const ask = createElicitationApproval(server);
    expect(await ask({ title: "Add this note?", summary: 'Note: "synthetic"' })).toBe(
      "unavailable",
    );
    expect(await ask({ title: "Add this note?", summary: 'Note: "again"' })).toBe("denied");
    resetStarHintSession();
    writeStarHint({}, tty([]));
    expect(await ask({ title: "Add this note?", summary: 'Note: "third"' })).toBe("denied");

    const plain = (summary: string) =>
      `Add this note?\n\n${summary}\n\nNothing is saved unless you approve.`;
    expect(seen.map((entry) => entry.message)).toEqual([
      plain('Note: "synthetic"'),
      plain('Note: "again"'),
      plain('Note: "third"'),
    ]);
    for (const entry of seen) {
      expect(entry.message).not.toContain(STAR_HINT);
      expect(entry.message).not.toContain("github.com/cbetz/last-ehr");
      expect(entry.schema).not.toContain(STAR_HINT);
      expect(entry.schema).not.toContain("github.com/cbetz/last-ehr");
    }
    expect(stdout).not.toHaveBeenCalled();
  });

  it("never puts the sentence on a batch review dialog", async () => {
    const messages: string[] = [];
    const server = {
      elicitInput: async (params: { message: string }) => {
        messages.push(params.message);
        return { action: "decline" as const };
      },
    } as unknown as Server;
    writeStarHint({}, tty([], false));
    const form = createElicitationForm(server);
    const schema = {
      type: "object" as const,
      properties: { decision_p1: { type: "string" } },
    };
    await form({ message: "Review each proposal.", requestedSchema: schema });
    resetStarHintSession();
    writeStarHint({}, tty([]));
    await form({ message: "Review each proposal.", requestedSchema: schema });
    expect(messages).toEqual(["Review each proposal.", "Review each proposal."]);
    for (const message of messages) {
      expect(message).not.toContain(STAR_HINT);
      expect(message).not.toContain("github.com/cbetz/last-ehr");
    }
    expect(stdout).not.toHaveBeenCalled();
  });
});
