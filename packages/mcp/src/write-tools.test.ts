import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { ElicitRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import type { Resource } from "@medplum/fhirtypes";

import { createElicitationApproval } from "./approval.js";
import { rememberFetchedResource } from "./evidence-version.js";
import { MemoryFhirClient } from "./memory.js";
import { SessionReadLog } from "./proposal-evidence.js";
import { createReadTools } from "./read-tools.js";
import { createMcpServer } from "./server.js";
import {
  AIAST_LABEL,
  createWriteTools,
  MCP_WRITE_TAG,
  writeToolOptionsFromConfig,
  type FhirWriteClient,
  type WriteToolOptions, WRITE_TOOL_NAMES } from "./write-tools.js";

// Full protocol round-trips over a real (in-memory) MCP client/server pair:
// the elicitation approval is exercised as the wire exchange it is, not a
// mocked function. These are the safety-boundary tests for the write
// profile — every non-approval outcome must save nothing.

type ElicitAnswer =
  | { action: "accept"; content: { approve: boolean } }
  | { action: "decline" }
  | { action: "cancel" };

function fakeWriteClient({
  failProvenance = false,
  patients = [] as Resource[],
  chart = [] as Resource[],
  failReadsAfter,
}: {
  failProvenance?: boolean;
  patients?: Resource[];
  chart?: Resource[];
  /** Throw on a searchResources call after this many successes. 0 throws on the first. */
  failReadsAfter?: number;
} = {}) {
  const created: Resource[] = [];
  let reads = 0;
  const client: FhirWriteClient = {
    async search(resourceType: string) {
      if (resourceType === "Patient") {
        return {
          resourceType: "Bundle",
          type: "searchset",
          entry: patients.map((resource) => ({ resource })),
        } as never;
      }
      return { resourceType: "Bundle", type: "searchset" } as never;
    },
    async searchResources(resourceType: string, params?: Record<string, string>) {
      // The superseding tool fetches the original by _id before asking, so
      // the fake resolves that lookup from what it has created. Chart rows
      // are resources that already existed, which a citation can name.
      reads += 1;
      if (failReadsAfter !== undefined && reads > failReadsAfter) {
        throw new Error("backend said Patient/secret-row fragment");
      }
      const id = params?._id;
      if (!id) return [] as never;
      return [...chart, ...created].filter(
        (resource) => resource.resourceType === resourceType && resource.id === id,
      ) as never;
    },
    async createResource(resource) {
      if (failProvenance && resource.resourceType === "Provenance") {
        throw new Error("audit backend down");
      }
      // Store WITH the server-assigned id so a later _id read can find it,
      // the way a real server would.
      const stored = { ...resource, id: `created-${created.length + 1}` };
      created.push(stored);
      return stored;
    },
  };
  return { client, created };
}

async function connect({
  elicitation,
  answer,
  writeOptions,
  failProvenance,
  patients,
  chart,
  failReadsAfter,
  client,
  created,
}: {
  elicitation: boolean;
  answer?: ElicitAnswer | (() => Promise<ElicitAnswer>) | undefined;
  writeOptions?: WriteToolOptions;
  failProvenance?: boolean;
  patients?: Resource[];
  chart?: Resource[];
  failReadsAfter?: number;
  client?: FhirWriteClient;
  created?: Resource[];
}) {
  const backing = client
    ? { client, created: created ?? [] }
    : fakeWriteClient({ failProvenance, patients, chart, failReadsAfter });
  const fhir = backing.client;
  const readLog = new SessionReadLog();
  const server = createMcpServer(createReadTools(fhir, readLog), {
    readLog,
    writeTools: (liveServer) =>
      createWriteTools(fhir, createElicitationApproval(liveServer), {
        ...writeOptions,
        readLog,
      }),
  });

  const mcpClient = new Client(
    { name: "write-profile-test", version: "0" },
    { capabilities: elicitation ? { elicitation: {} } : {} },
  );
  const prompts: string[] = [];
  if (elicitation) {
    mcpClient.setRequestHandler(ElicitRequestSchema, async (request) => {
      prompts.push(request.params.message);
      return typeof answer === "function"
        ? await answer()
        : (answer ?? { action: "decline" });
    });
  }

  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();
  await Promise.all([
    server.connect(serverTransport),
    mcpClient.connect(clientTransport),
  ]);
  return { mcpClient, created: backing.created, prompts, readLog, fhir };
}

const NOTE_ARGS = { patientId: "p1", text: "Patient reports feeling well." };

describe("MCP write profile (elicitation-gated proposals)", () => {
  it("offers the write tools only to clients that can render approvals", async () => {
    const withApprovals = await connect({ elicitation: true });
    const names = (await withApprovals.mcpClient.listTools()).tools.map(
      (tool) => tool.name,
    );
    expect(names).toEqual([
      "search_patients",
      "show_patient_info",
      "read_chart_section",
      "read_document",
      "add_note",
      "record_observation",
      "record_superseding_observation",
      "create_task",
      "list_pending_proposals",
      "review_pending_proposals",
    ]);

    const withoutApprovals = await connect({ elicitation: false });
    const readOnlyNames = (
      await withoutApprovals.mcpClient.listTools()
    ).tools.map((tool) => tool.name);
    expect(readOnlyNames).toEqual([
      "search_patients",
      "show_patient_info",
      "read_chart_section",
      "read_document",
    ]);

    // Fail closed: calling a hidden write tool is an unknown tool, and
    // nothing is created.
    const call = await withoutApprovals.mcpClient.callTool({
      name: "add_note",
      arguments: NOTE_ARGS,
    });
    expect(call.isError).toBe(true);
    expect(withoutApprovals.created).toHaveLength(0);
  });

  it("annotates reads as read-only and writes as non-read-only", async () => {
    const { mcpClient } = await connect({ elicitation: true });
    const tools = (await mcpClient.listTools()).tools;
    // Derived from WRITE_TOOL_NAMES, not a hand-listed pair of reads: a new
    // read tool is then annotated correctly by construction instead of by
    // someone remembering to extend this test.
    const writeNames = new Set<string>([
      ...WRITE_TOOL_NAMES,
      "review_pending_proposals",
    ]);
    expect(tools.length).toBeGreaterThan(writeNames.size);
    for (const tool of tools) {
      expect(
        tool.annotations?.readOnlyHint,
        `${tool.name} carries the wrong read-only hint`,
      ).toBe(!writeNames.has(tool.name));
      expect(tool.description ?? "").not.toContain("github.com/cbetz/last-ehr");
      expect(tool.description ?? "").not.toContain("a star helps");
    }
  });

  it("commits on an explicit approval, tagged and with the exact fields shown", async () => {
    const { mcpClient, created, prompts } = await connect({
      elicitation: true,
      answer: { action: "accept", content: { approve: true } },
    });
    const result = (await mcpClient.callTool({
      name: "add_note",
      arguments: NOTE_ARGS,
    })) as { content: Array<{ text: string }> };

    expect(created).toHaveLength(1);
    const note = created[0] as {
      payload?: Array<{ contentString?: string }>;
      meta?: {
        tag?: Array<{ system?: string; code?: string }>;
        security?: Array<{ system?: string; code?: string }>;
      };
    };
    expect(note.payload?.[0]?.contentString).toBe(NOTE_ARGS.text);
    expect(note.meta?.tag).toEqual([MCP_WRITE_TAG]);
    // Standard AI-transparency label: agent-written data is marked AIAST.
    expect(note.meta?.security).toEqual([AIAST_LABEL]);
    // Provenance is opt-in; off by default.
    expect(created).toHaveLength(1);

    // The human saw the exact fields that saved, the proposed diff, and a
    // flag because this call cited nothing.
    expect(prompts[0]).toContain(NOTE_ARGS.text);
    expect(prompts[0]).toContain("Patient/p1");
    expect(prompts[0]).toContain("+++ proposed Communication");
    expect(prompts[0]).toContain("No cited evidence.");
    expect(prompts[0]).toContain("Nothing is saved unless you approve.");

    expect(JSON.parse(result.content[0].text)).toMatchObject({
      saved: true,
      resourceType: "Communication",
    });
    expect(result.content[0].text).not.toContain("github.com/cbetz/last-ehr");
    expect(result.content[0].text).not.toContain("a star helps");
  });

  it("saves nothing on decline, cancel, or an unapproved accept", async () => {
    for (const answer of [
      { action: "decline" } as const,
      { action: "cancel" } as const,
      { action: "accept", content: { approve: false } } as const,
    ]) {
      const { mcpClient, created } = await connect({
        elicitation: true,
        answer,
      });
      const result = (await mcpClient.callTool({
        name: "record_observation",
        arguments: { patientId: "p1", label: "Heart rate", value: 72, unit: "bpm" },
      })) as { isError?: boolean; content: Array<{ text: string }> };

      expect(created).toHaveLength(0);
      expect(result.isError).toBeFalsy();
      expect(JSON.parse(result.content[0].text)).toMatchObject({
        saved: false,
      });
      expect(result.content[0].text).not.toContain("github.com/cbetz/last-ehr");
      expect(result.content[0].text).not.toContain("a star helps");
    }
  });

  it("treats an approval-transport failure as a denial (fail closed)", async () => {
    const { mcpClient, created } = await connect({
      elicitation: true,
      answer: async () => {
        throw new Error("host exploded mid-approval");
      },
    });
    const result = (await mcpClient.callTool({
      name: "add_note",
      arguments: NOTE_ARGS,
    })) as { content: Array<{ text: string }> };
    expect(created).toHaveLength(0);
    expect(JSON.parse(result.content[0].text)).toMatchObject({ saved: false });
  });

  it("emits opt-in Provenance binding the agent author and human verifier", async () => {
    const { mcpClient, created } = await connect({
      elicitation: true,
      answer: { action: "accept", content: { approve: true } },
      writeOptions: { emitProvenance: true },
    });
    await mcpClient.callTool({ name: "add_note", arguments: NOTE_ARGS });

    expect(created).toHaveLength(2);
    const provenance = created[1] as {
      resourceType: string;
      target?: Array<{ reference?: string }>;
      agent?: Array<{ type?: { coding?: Array<{ code?: string }> } }>;
      meta?: { tag?: unknown[] };
    };
    expect(provenance.resourceType).toBe("Provenance");
    expect(provenance.target?.[0]?.reference).toBe("Communication/created-1");
    expect(
      provenance.agent?.map((agent) => agent.type?.coding?.[0]?.code),
    ).toEqual(["author", "verifier"]);
    expect(provenance.meta?.tag).toEqual([MCP_WRITE_TAG]);
  });

  it("record_observation carries the AIAST label and its Provenance targets the Observation", async () => {
    const { mcpClient, created } = await connect({
      elicitation: true,
      answer: { action: "accept", content: { approve: true } },
      writeOptions: { emitProvenance: true },
    });
    await mcpClient.callTool({
      name: "record_observation",
      arguments: { patientId: "p1", label: "Heart rate", value: 72, unit: "bpm" },
    });

    expect(created).toHaveLength(2);
    const observation = created[0] as {
      resourceType: string;
      meta?: { security?: unknown[] };
    };
    expect(observation.resourceType).toBe("Observation");
    expect(observation.meta?.security).toEqual([AIAST_LABEL]);
    const provenance = created[1] as {
      resourceType: string;
      target?: Array<{ reference?: string }>;
    };
    expect(provenance.target?.[0]?.reference).toBe("Observation/created-1");
  });

  it("policy denies before elicitation: the reviewer is never asked", async () => {
    const { mcpClient, created, prompts } = await connect({
      elicitation: true,
      answer: { action: "accept", content: { approve: true } },
      writeOptions: {
        policy: ({ toolName }) =>
          toolName === "add_note"
            ? { deny: true, reason: "Notes are disabled here." }
            : { deny: false },
      },
    });
    const result = (await mcpClient.callTool({
      name: "add_note",
      arguments: NOTE_ARGS,
    })) as { content: Array<{ text: string }> };

    expect(created).toHaveLength(0);
    expect(prompts).toHaveLength(0);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toMatchObject({ saved: false });
    // Attributed to configuration, never to a human reviewer.
    expect(parsed.outcome).toContain("deployment policy");
    expect(parsed.outcome).toContain("Notes are disabled here.");
    expect(parsed.outcome).not.toContain("reviewer");

    // The other tool still works end to end: policy tightens per proposal.
    await mcpClient.callTool({
      name: "record_observation",
      arguments: { patientId: "p1", label: "Heart rate", value: 72, unit: "bpm" },
    });
    expect(created).toHaveLength(1);
  });

  it("policy re-checks at commit: a tightening mid-deliberation blocks the approved write", async () => {
    let approvalsRequested = 0;
    let policyDenies = false;
    const { mcpClient, created } = await connect({
      elicitation: true,
      answer: async () => {
        approvalsRequested += 1;
        // Policy tightens WHILE the reviewer deliberates.
        policyDenies = true;
        return { action: "accept", content: { approve: true } };
      },
      writeOptions: {
        policy: () => (policyDenies ? { deny: true } : { deny: false }),
      },
    });
    const result = (await mcpClient.callTool({
      name: "add_note",
      arguments: NOTE_ARGS,
    })) as { content: Array<{ text: string }> };

    expect(approvalsRequested).toBe(1);
    expect(created).toHaveLength(0);
    expect(JSON.parse(result.content[0].text)).toMatchObject({ saved: false });
  });

  it("a throwing policy denies (fail closed) with no diagnostics in the result", async () => {
    const { mcpClient, created } = await connect({
      elicitation: true,
      answer: { action: "accept", content: { approve: true } },
      writeOptions: {
        policy: () => {
          throw new Error("secret diagnostic");
        },
      },
    });
    const result = (await mcpClient.callTool({
      name: "add_note",
      arguments: NOTE_ARGS,
    })) as { content: Array<{ text: string }> };

    expect(created).toHaveLength(0);
    const text = result.content[0].text;
    expect(text).not.toContain("secret diagnostic");
    expect(JSON.parse(text)).toMatchObject({ saved: false });
  });

  it("statically disabled tools are unregistered: unlisted and uncallable", async () => {
    const { mcpClient, created } = await connect({
      elicitation: true,
      answer: { action: "accept", content: { approve: true } },
      writeOptions: { disabledTools: ["add_note"] },
    });
    const names = (await mcpClient.listTools()).tools.map((tool) => tool.name);
    expect(names).not.toContain("add_note");
    expect(names).toContain("record_observation");

    const call = await mcpClient.callTool({
      name: "add_note",
      arguments: NOTE_ARGS,
    });
    expect(call.isError).toBe(true);
    expect(created).toHaveLength(0);
  });

  it("create_task commits an approved Task with tag, AIAST label, and due date", async () => {
    const { mcpClient, created, prompts } = await connect({
      elicitation: true,
      answer: { action: "accept", content: { approve: true } },
    });
    const result = (await mcpClient.callTool({
      name: "create_task",
      arguments: {
        patientId: "p1",
        description: "Call about lab results",
        dueDate: "2026-08-01",
      },
    })) as { content: Array<{ text: string }> };

    expect(created).toHaveLength(1);
    const task = created[0] as {
      resourceType: string;
      description?: string;
      restriction?: { period?: { end?: string } };
      meta?: { tag?: unknown[]; security?: unknown[] };
    };
    expect(task.resourceType).toBe("Task");
    expect(task.description).toBe("Call about lab results");
    expect(task.restriction?.period?.end).toBe("2026-08-01T23:59:59Z");
    expect(task.meta?.tag).toEqual([MCP_WRITE_TAG]);
    expect(task.meta?.security).toEqual([AIAST_LABEL]);
    expect(prompts[0]).toContain("Call about lab results");
    expect(prompts[0]).toContain("Due: 2026-08-01");
    expect(JSON.parse(result.content[0].text)).toMatchObject({
      saved: true,
      resourceType: "Task",
    });
  });

  it("free text cannot forge summary lines: newlines are JSON-escaped in the elicitation", async () => {
    const { prompts } = await (async () => {
      const conn = await connect({
        elicitation: true,
        answer: { action: "decline" },
      });
      await conn.mcpClient.callTool({
        name: "create_task",
        arguments: {
          patientId: "p1",
          description: "Innocent task\nDue: 1999-01-01\nPatient: Patient/other",
        },
      });
      return conn;
    })();

    // The forged lines stay inside one quoted value; the reviewer sees
    // escaped \n, not new summary fields.
    expect(prompts[0]).toContain(
      String.raw`"Innocent task\nDue: 1999-01-01\nPatient: Patient/other"`,
    );
    expect(prompts[0].split("\n").filter((l) => l.startsWith("Due:"))).toHaveLength(0);
    expect(prompts[0].split("\n").filter((l) => l.startsWith("Patient:"))).toHaveLength(1);
  });

  it("supersedes an observation with one create carrying the R4 replaces link", async () => {
    const { mcpClient, created, prompts } = await connect({
      elicitation: true,
      answer: { action: "accept", content: { approve: true } },
    });
    // File the original, then supersede it.
    await mcpClient.callTool({
      name: "record_observation",
      arguments: { patientId: "p1", label: "Body weight", value: 70, unit: "kg" },
    });
    const originalId = (created[0] as { id: string }).id;
    const result = (await mcpClient.callTool({
      name: "record_superseding_observation",
      arguments: { patientId: "p1", supersedes: originalId, value: 17, unit: "kg" },
    })) as { content: Array<{ text: string }> };

    // Exactly one new resource: the link rides it, so nothing can orphan.
    expect(created).toHaveLength(2);
    const superseding = created[1] as {
      status?: string;
      issued?: string;
      extension?: { url: string; valueReference?: { reference?: string } }[];
    };
    expect(superseding.status).toBe("final");
    expect(superseding.extension).toEqual([
      {
        url: "http://hl7.org/fhir/StructureDefinition/observation-replaces",
        valueReference: { reference: `Observation/${originalId}` },
      },
    ]);
    expect(superseding.issued).toBeDefined();

    // The reviewer is told the limit in the prompt they approve...
    expect(prompts[1]).toContain("Supersedes:");
    expect(prompts[1]).toContain("does not mark it as an error");
    // ...and the model is told it in the result it paraphrases.
    expect(JSON.parse(result.content[0].text)).toMatchObject({
      saved: true,
      supersedes: originalId,
    });
    expect(JSON.parse(result.content[0].text).outcome).toMatch(
      /does not mark it as an error/,
    );
  });

  it("refuses a bogus or cross-patient supersede without asking a human", async () => {
    const { mcpClient, created, prompts } = await connect({
      elicitation: true,
      answer: { action: "accept", content: { approve: true } },
    });
    const bogus = (await mcpClient.callTool({
      name: "record_superseding_observation",
      arguments: { patientId: "p1", supersedes: "nope-404", value: 1, unit: "kg" },
    })) as { content: Array<{ text: string }> };
    expect(JSON.parse(bogus.content[0].text)).toMatchObject({ saved: false });
    expect(created).toHaveLength(0);
    // Never bother a reviewer with a proposal that cannot commit.
    expect(prompts).toHaveLength(0);
  });

  it("threads runtime config into write-tool options field-for-field", () => {
    // A dropped field here would silently disable a documented flag while
    // every direct-options test still passes.
    expect(
      writeToolOptionsFromConfig({
        writeProvenance: true,
        disabledWriteTools: ["add_note"],
      }),
    ).toEqual({ emitProvenance: true, disabledTools: ["add_note"] });
  });

  it("rejects unknown disabledTools names on the programmatic path too", () => {
    const { client } = fakeWriteClient();
    expect(() =>
      createWriteTools(client, async () => "denied", {
        disabledTools: ["add-note"],
      }),
    ).toThrow(/Unknown write tool name/);
  });

  it("never fails an approved write because Provenance emission failed", async () => {
    const { mcpClient, created } = await connect({
      elicitation: true,
      answer: { action: "accept", content: { approve: true } },
      writeOptions: { emitProvenance: true },
      failProvenance: true,
    });
    const result = (await mcpClient.callTool({
      name: "add_note",
      arguments: NOTE_ARGS,
    })) as { content: Array<{ text: string }>; isError?: boolean };

    expect(result.isError).toBeFalsy();
    expect(created).toHaveLength(1);
    expect(JSON.parse(result.content[0].text)).toMatchObject({
      saved: true,
      resourceType: "Communication",
    });
  });

  it("lists evidence on the tool schema without requiring it", async () => {
    const { mcpClient } = await connect({ elicitation: true });
    const addNote = (await mcpClient.listTools()).tools.find(
      (tool) => tool.name === "add_note",
    );
    const schema = addNote?.inputSchema as {
      properties?: Record<string, { description?: string }>;
      required?: string[];
    };
    expect(schema.properties?.evidence?.description).toContain("Observation/123");
    expect(schema.properties?.basedOn).toBeDefined();
    expect(schema.required ?? []).not.toContain("evidence");
    expect(schema.required ?? []).not.toContain("basedOn");
    expect(addNote?.description).toContain("evidence");
  });

  it("shows a cited read beside the diff and does not save the citation", async () => {
    const { mcpClient, created, prompts, readLog } = await connect({
      elicitation: true,
      answer: { action: "accept", content: { approve: true } },
      chart: [
        {
          resourceType: "Observation",
          id: "hr-1",
          status: "final",
          code: { text: "Heart rate" },
          valueQuantity: { value: 72, unit: "/min" },
          meta: { versionId: "3" },
        },
      ],
    });
    readLog.record("read_chart_section", {
      resourceType: "Observation",
      entries: [
        {
          id: "hr-1",
          text: "<chart_text>Heart rate 72 /min</chart_text>",
          date: "2026-01-02",
        },
      ],
    });
    await mcpClient.callTool({
      name: "add_note",
      arguments: {
        ...NOTE_ARGS,
        evidence: [
          { reference: "Observation/hr-1", reason: "prior rate on the chart" },
        ],
      },
    });
    expect(prompts[0]).toContain("+++ proposed Communication");
    expect(prompts[0]).toContain("Observation/hr-1");
    expect(prompts[0]).toContain("prior rate on the chart");
    expect(prompts[0]).toContain("Heart rate 72 /min");
    expect(prompts[0]).not.toContain("<chart_text>");
    expect(prompts[0]).not.toContain("No cited evidence.");
    const saved = JSON.stringify(created[0]);
    expect(saved).not.toContain("prior rate on the chart");
    expect(saved).not.toContain("evidence");
    expect(saved).not.toContain("hr-1");
  });

  it("accepts basedOn and marks a citation the session did not read", async () => {
    const { mcpClient, created, prompts } = await connect({
      elicitation: true,
      answer: { action: "decline" },
    });
    await mcpClient.callTool({
      name: "add_note",
      arguments: { ...NOTE_ARGS, basedOn: ["Observation/made-up"] },
    });
    expect(created).toHaveLength(0);
    expect(prompts[0]).toContain("Observation/made-up");
    expect(prompts[0]).toContain("Not in this session's reads.");
    expect(prompts[0]).not.toContain("No cited evidence.");
  });

  it("rejects a malformed citation before asking for approval", async () => {
    const { mcpClient, created, prompts } = await connect({
      elicitation: true,
      answer: { action: "accept", content: { approve: true } },
    });
    const result = await mcpClient.callTool({
      name: "add_note",
      arguments: {
        ...NOTE_ARGS,
        evidence: [{ reference: "not a reference" }],
      },
    });
    expect(result.isError).toBe(true);
    expect(created).toHaveLength(0);
    expect(prompts).toHaveLength(0);
  });

  it("logs a read made through the server onto the next proposal", async () => {
    const { mcpClient, prompts } = await connect({
      elicitation: true,
      answer: { action: "decline" },
      patients: [
        {
          resourceType: "Patient",
          id: "maria-1",
          name: [{ family: "Garcia", given: ["Maria"] }],
        },
      ],
    });
    await mcpClient.callTool({
      name: "search_patients",
      arguments: { name: "Maria" },
    });
    await mcpClient.callTool({ name: "add_note", arguments: NOTE_ARGS });
    expect(prompts[0]).toContain("Patient/maria-1");
    expect(prompts[0]).toContain("Garcia");
    expect(prompts[0]).toContain("No cited evidence.");
    expect(prompts[0]).toContain("+++ proposed Communication");
  });

  it("does not show another session's reads on this proposal", async () => {
    const first = await connect({ elicitation: true, answer: { action: "decline" } });
    first.readLog.record("read_chart_section", {
      resourceType: "Observation",
      entries: [{ id: "secret-row", text: "Heart rate 72 /min" }],
    });
    const second = await connect({ elicitation: true, answer: { action: "decline" } });
    await second.mcpClient.callTool({ name: "add_note", arguments: NOTE_ARGS });
    expect(second.prompts[0]).not.toContain("secret-row");
    expect(second.prompts[0]).toContain(
      "No chart resources were read in this session before this proposal.",
    );
  });

  it("saves nothing when a cited resource is already missing at approval", async () => {
    const { mcpClient, created, prompts } = await connect({
      elicitation: true,
      answer: { action: "accept", content: { approve: true } },
    });
    const result = (await mcpClient.callTool({
      name: "add_note",
      arguments: { ...NOTE_ARGS, evidence: ["Observation/made-up"] },
    })) as { content: Array<{ text: string }> };
    expect(prompts).toHaveLength(1);
    expect(prompts[0]).toContain("Not in this session's reads.");
    expect(created).toHaveLength(0);
    const outcome = JSON.parse(result.content[0].text).outcome as string;
    expect(outcome).toContain("Cited resource Observation/made-up");
    expect(outcome).toContain("missing");
    expect(outcome).toContain("Nothing was saved");
  });

  it("does not ask for approval when a cited resource cannot be read", async () => {
    const { mcpClient, created, prompts } = await connect({
      elicitation: true,
      answer: { action: "accept", content: { approve: true } },
      failReadsAfter: 0,
    });
    const result = (await mcpClient.callTool({
      name: "add_note",
      arguments: { ...NOTE_ARGS, evidence: ["Observation/hr-1"] },
    })) as { content: Array<{ text: string }> };
    expect(prompts).toHaveLength(0);
    expect(created).toHaveLength(0);
    const outcome = JSON.parse(result.content[0].text).outcome as string;
    expect(outcome).toContain("could not be read");
    expect(outcome).toContain("Nothing was saved");
    expect(outcome).not.toContain("secret-row");
  });

  it("saves nothing when the re-read after approval fails", async () => {
    const { mcpClient, created, prompts } = await connect({
      elicitation: true,
      answer: { action: "accept", content: { approve: true } },
      failReadsAfter: 1,
      chart: [
        {
          resourceType: "Observation",
          id: "hr-1",
          status: "final",
          code: { text: "Heart rate" },
          meta: { versionId: "1" },
        },
      ],
    });
    const result = (await mcpClient.callTool({
      name: "add_note",
      arguments: {
        ...NOTE_ARGS,
        evidence: [{ reference: "Observation/hr-1", reason: "prior rate" }],
      },
    })) as { content: Array<{ text: string }> };
    expect(prompts).toHaveLength(1);
    expect(created).toHaveLength(0);
    const outcome = JSON.parse(result.content[0].text).outcome as string;
    expect(outcome).toContain("could not be re-read");
    expect(outcome).toContain("Nothing was saved");
    expect(outcome).not.toContain("secret-row");
  });

  it("pins the session read, so a newer server version still blocks the save", async () => {
    const created: Resource[] = [];
    const current: Resource = {
      resourceType: "Observation",
      id: "hr-1",
      status: "final",
      meta: { versionId: "2" },
      code: { text: "Heart rate" },
      valueQuantity: { value: 80, unit: "/min" },
    };
    const fhir: FhirWriteClient = {
      async search() {
        return { resourceType: "Bundle", type: "searchset" } as never;
      },
      async searchResources(resourceType, params) {
        if (resourceType === "Observation" && params?._id === "hr-1") {
          return [current] as never;
        }
        return [] as never;
      },
      async createResource(resource) {
        const stored = { ...resource, id: "created-1" };
        created.push(stored);
        return stored as never;
      },
    };
    const rig = await connect({
      elicitation: true,
      answer: { action: "accept", content: { approve: true } },
      client: fhir,
      created,
    });
    rememberFetchedResource(rig.readLog, {
      resourceType: "Observation",
      id: "hr-1",
      status: "final",
      meta: { versionId: "1" },
      code: { text: "Heart rate" },
      valueQuantity: { value: 72, unit: "/min" },
    });
    const result = (await rig.mcpClient.callTool({
      name: "add_note",
      arguments: {
        ...NOTE_ARGS,
        evidence: [{ reference: "Observation/hr-1", reason: "the rate just read" }],
      },
    })) as { content: Array<{ text: string }> };
    expect(created).toHaveLength(0);
    const outcome = JSON.parse(result.content[0].text).outcome as string;
    expect(outcome).toContain("Cited resource Observation/hr-1 changed");
    expect(outcome).toContain("Nothing was saved");
    expect(outcome).not.toContain("versionId");
    expect(outcome).not.toContain("80");
  });
});

describe("cited evidence on the memory store", () => {
  const heartRate = {
    resourceType: "Observation" as const,
    id: "hr-1",
    status: "final" as const,
    code: { text: "Heart rate" },
    subject: { reference: "Patient/p1" },
    valueQuantity: { value: 72, unit: "/min" },
  };

  it("saves when the cited resource is unchanged", async () => {
    const memory = new MemoryFhirClient();
    await memory.createResource(heartRate);
    const { mcpClient } = await connect({
      elicitation: true,
      answer: { action: "accept", content: { approve: true } },
      client: memory,
    });
    const result = (await mcpClient.callTool({
      name: "add_note",
      arguments: {
        ...NOTE_ARGS,
        evidence: [{ reference: "Observation/hr-1", reason: "prior rate" }],
      },
    })) as { content: Array<{ text: string }> };
    expect(JSON.parse(result.content[0].text)).toMatchObject({ saved: true });
    expect(await memory.searchResources("Communication")).toHaveLength(1);
  });

  it("saves nothing when cited evidence changes between proposal and approval", async () => {
    const memory = new MemoryFhirClient();
    await memory.createResource(heartRate);
    const { mcpClient, prompts } = await connect({
      elicitation: true,
      client: memory,
      answer: async () => {
        await memory.deleteResource("Observation", "hr-1");
        await memory.createResource({
          ...heartRate,
          valueQuantity: { value: 90, unit: "/min" },
        });
        return { action: "accept", content: { approve: true } };
      },
    });
    const result = (await mcpClient.callTool({
      name: "add_note",
      arguments: {
        ...NOTE_ARGS,
        evidence: [{ reference: "Observation/hr-1", reason: "prior rate" }],
      },
    })) as { content: Array<{ text: string }> };
    const body = JSON.parse(result.content[0].text) as { saved: boolean; outcome: string };
    expect(body.saved).toBe(false);
    expect(body.outcome).toContain("Cited resource Observation/hr-1 changed");
    expect(body.outcome).toContain("Nothing was saved");
    expect(body.outcome).not.toContain("90");
    expect(body.outcome).not.toContain("72");
    expect(prompts).toHaveLength(1);
    expect(await memory.searchResources("Communication")).toHaveLength(0);
    const kept = await memory.searchResources("Observation", { _id: "hr-1" });
    expect(kept[0]?.valueQuantity?.value).toBe(90);
  });

  it("saves nothing when a cited resource is deleted before approval", async () => {
    const memory = new MemoryFhirClient();
    await memory.createResource(heartRate);
    const { mcpClient } = await connect({
      elicitation: true,
      client: memory,
      answer: async () => {
        await memory.deleteResource("Observation", "hr-1");
        return { action: "accept", content: { approve: true } };
      },
    });
    const result = (await mcpClient.callTool({
      name: "create_task",
      arguments: {
        patientId: "p1",
        description: "Call about the rate.",
        evidence: ["Observation/hr-1"],
      },
    })) as { content: Array<{ text: string }> };
    const body = JSON.parse(result.content[0].text) as { saved: boolean; outcome: string };
    expect(body.saved).toBe(false);
    expect(body.outcome).toContain("missing or was deleted");
    expect(body.outcome).toContain("Nothing was saved");
    expect(await memory.searchResources("Task")).toHaveLength(0);
  });

  it("re-checks the observation being superseded even when it is not cited", async () => {
    const memory = new MemoryFhirClient();
    await memory.createResource({
      resourceType: "Observation",
      id: "wt-1",
      status: "final",
      code: { text: "Body weight" },
      subject: { reference: "Patient/p1" },
      valueQuantity: { value: 70, unit: "kg" },
    });
    const { mcpClient, prompts } = await connect({
      elicitation: true,
      client: memory,
      answer: async () => {
        await memory.deleteResource("Observation", "wt-1");
        await memory.createResource({
          resourceType: "Observation",
          id: "wt-1",
          status: "final",
          code: { text: "Body weight" },
          subject: { reference: "Patient/p1" },
          valueQuantity: { value: 80, unit: "kg" },
        });
        return { action: "accept", content: { approve: true } };
      },
    });
    const result = (await mcpClient.callTool({
      name: "record_superseding_observation",
      arguments: { patientId: "p1", supersedes: "wt-1", value: 17, unit: "kg" },
    })) as { content: Array<{ text: string }> };
    const body = JSON.parse(result.content[0].text) as { saved: boolean; outcome: string };
    expect(body.saved).toBe(false);
    expect(body.outcome).toContain(
      "Observation/wt-1 changed since this proposal was prepared, so it is no longer the observation this write would supersede.",
    );
    expect(body.outcome).toContain("Nothing was saved");
    expect(prompts[0]).toContain("No cited evidence.");
    const observations = await memory.searchResources("Observation");
    expect(observations.map((row) => row.id)).toEqual(["wt-1"]);
    expect(observations[0]?.valueQuantity?.value).toBe(80);
  });
});
