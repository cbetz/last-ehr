import { afterEach, describe, expect, it, vi } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { CallToolResultSchema, ElicitRequestSchema } from "@modelcontextprotocol/sdk/types.js";

import { loadMcpConfig } from "./config.js";
import { runDoctor } from "./doctor.js";
import { oracleOpenNextSteps } from "./cli-hints.js";
import { renderInit } from "./init.js";
import {
  ORACLE_OPEN_RATE_LIMITED,
  ORACLE_OPEN_TOOL_NOTE,
  ORACLE_OPEN_UNAVAILABLE,
  ORACLE_OPEN_UNREACHABLE,
  ORACLE_OPEN_WRITE_NOTICE,
} from "./oracle-open.js";
import { createSandboxClient } from "./sandbox-client.js";
import { ORACLE_OPEN_SANDBOX_BASE_URL } from "./sandbox-config.js";
import { createReadTools } from "./read-tools.js";
import {
  buildInstructions,
  buildMcpServer,
  callMcpTool,
  MCP_SERVER_VERSION,
} from "./server.js";

const OPEN_ENV = {
  LASTEHR_EXPERIMENTAL_FHIR_ADAPTERS: "1",
  LASTEHR_BACKEND: "oracle-open",
  LASTEHR_MCP_WRITES: "proposal",
} as const;

const MUTATING = ["POST", "PUT", "PATCH", "DELETE"];

function patientBundle() {
  return {
    resourceType: "Bundle",
    type: "searchset",
    entry: [
      {
        resource: {
          resourceType: "Patient",
          id: "12742400",
          name: [{ family: "Peters", given: ["Tim"] }],
        },
      },
    ],
  };
}

type FetchCall = {
  method: string;
  url: string;
  authorization: string | null;
  body: unknown;
};

function recordingFetch(bodyFor: (url: string) => unknown = () => patientBundle()) {
  const calls: FetchCall[] = [];
  const fetchFn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const method = (init?.method ?? "GET").toUpperCase();
    const url = String(input);
    calls.push({
      method,
      url,
      authorization: new Headers(init?.headers).get("authorization"),
      body: init?.body,
    });
    if (MUTATING.includes(method)) {
      throw new Error(`mutating ${method} ${url}`);
    }
    const payload = bodyFor(url);
    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: { "content-type": "application/fhir+json" },
    });
  });
  return { calls, fetchFn: fetchFn as typeof globalThis.fetch };
}

function toolText(result: unknown): string {
  return CallToolResultSchema.parse(result).content
    .filter((item) => item.type === "text")
    .map((item) => item.text)
    .join("\n");
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("oracle-open init", () => {
  it("prints a keyless config for every client and writes the experimental flag", () => {
    const json = JSON.parse(renderInit("json", "oracle-open"));
    expect(json.mcpServers.lastehr.env).toEqual(OPEN_ENV);
    expect(json.mcpServers.lastehr.args).toEqual(["-y", `@lastehr/mcp@${MCP_SERVER_VERSION}`]);
    expect(json.mcpServers.lastehr).not.toHaveProperty("type");
    expect(JSON.stringify(json)).not.toContain("PRIVATE_KEY");
    expect(JSON.stringify(json)).not.toContain("ACCESS_TOKEN");
    expect(JSON.stringify(json)).not.toContain("CLIENT_ID");

    const cursor = JSON.parse(renderInit("cursor", "oracle-open")).mcpServers.lastehr;
    expect(cursor.type).toBe("stdio");
    expect(cursor.env).toEqual(OPEN_ENV);

    const command = renderInit("claude-code", "oracle-open");
    const line = command.split("\n").find((entry) => entry.startsWith("claude mcp add"));
    expect(line).toContain("--env LASTEHR_EXPERIMENTAL_FHIR_ADAPTERS=1");
    expect(line).toContain("--env LASTEHR_BACKEND=oracle-open");
    expect(line).toContain("--env LASTEHR_MCP_WRITES=proposal");
    expect(line).toContain(`npx -y @lastehr/mcp@${MCP_SERVER_VERSION}`);
    expect(command).toContain("No account or token");
    expect(command).toContain("staged and not posted");
    expect(command).not.toContain("openssl");
    expect(command).not.toContain("<");
  });

  it("keeps the terminal hint to six lines and names the sandbox patients", () => {
    const lines = oracleOpenNextSteps().split("\n").filter((line) => line.length > 0);
    expect(lines).toHaveLength(6);
    expect(lines.join("\n")).toContain("Patient/12742400");
    expect(lines.join("\n")).toContain("Patient/12724066");
    expect(lines.join("\n")).toContain("staged and not posted");
    expect(oracleOpenNextSteps()).not.toMatch(/clinical|compliance|HIPAA|certified/i);
  });
});

describe("oracle-open configuration", () => {
  it("stays off without the experimental flag and needs no credentials when the flag is set", () => {
    expect(() => loadMcpConfig({ LASTEHR_BACKEND: "oracle-open" })).toThrow(
      /oracle-open stays off unless LASTEHR_EXPERIMENTAL_FHIR_ADAPTERS=1/,
    );
    expect(() => loadMcpConfig({ LASTEHR_BACKEND: "oracle-open" })).toThrow(/not posted/);
    expect(() => loadMcpConfig({ LASTEHR_BACKEND: "oracle-open" })).not.toThrow(/persists/);

    const config = loadMcpConfig({
      ...OPEN_ENV,
      LASTEHR_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\nSECRET\n-----END PRIVATE KEY-----",
      LASTEHR_ACCESS_TOKEN: "should-not-stick",
      LASTEHR_CLIENT_ID: "client",
      LASTEHR_SCOPES: "system/Patient.read",
    });
    expect(config.backend).toBe("oracle-open");
    expect(config.baseUrl).toBe(ORACLE_OPEN_SANDBOX_BASE_URL);
    expect(config.writePolicy).toBe("proposal");
    expect(config.sandbox?.openReadOnly).toBe(true);
    expect(config.sandbox?.profile).toBeUndefined();
    expect(config.sandbox?.privateKeyPem).toBeUndefined();
    expect(config.sandbox?.accessToken).toBeUndefined();
    expect(config.sandbox?.clientId).toBeUndefined();
    expect(config.sandbox?.tokenUrl).toBeUndefined();
    const serialized = JSON.stringify(config);
    expect(serialized).not.toContain("SECRET");
    expect(serialized).not.toContain("should-not-stick");
    expect(serialized).not.toContain("BEGIN PRIVATE KEY");
  });

  it("refuses a remote transport and a second backend selector", () => {
    expect(() =>
      loadMcpConfig({
        ...OPEN_ENV,
        LASTEHR_MCP_TRANSPORT: "http",
        LASTEHR_MCP_RESOURCE: "https://mcp.example.test/mcp",
        LASTEHR_MCP_OAUTH_ISSUER: "https://auth.example.test/",
        LASTEHR_MCP_OAUTH_JWKS_URI: "https://auth.example.test/jwks",
        LASTEHR_MCP_EXCHANGE_CLIENT_ID: "client",
        LASTEHR_MCP_TOKEN_ENDPOINT: "https://fhir.example.test/oauth2/token",
      }),
    ).toThrow(/oracle-open/);
    expect(() =>
      loadMcpConfig({ ...OPEN_ENV, FHIR_BACKEND: "hapi" }),
    ).toThrow(/not both/);
  });
});

describe("oracle-open reads and staged writes", () => {
  it("searches and reads with GET and no Authorization header", async () => {
    const { calls, fetchFn } = recordingFetch((url) =>
      url.endsWith("/Patient/12742400")
        ? { resourceType: "Patient", id: "12742400", name: [{ family: "Peters", given: ["Tim"] }] }
        : patientBundle(),
    );
    const config = loadMcpConfig({
      ...OPEN_ENV,
      LASTEHR_FHIR_BASE_URL: "https://fhir.example.test/r4",
    });
    const client = createSandboxClient(config.sandbox!, fetchFn);
    await client.search("Patient", { _id: "12742400", _count: "1" });
    await client.readResource!("Patient", "12742400");
    const staged = await client.stageApprovedWrite!({
      resourceType: "Observation",
      status: "final",
      code: { text: "probe" },
    });
    await client.createResource({
      resourceType: "Communication",
      status: "completed",
    });

    expect(calls.map((call) => call.method)).toEqual(["GET", "GET"]);
    expect(calls[0]?.url).toBe("https://fhir.example.test/r4/Patient?_id=12742400");
    expect(calls[0]?.url).not.toContain("_count");
    expect(calls.every((call) => call.authorization === null)).toBe(true);
    expect(calls.every((call) => call.body === undefined)).toBe(true);
    expect(staged.stagedId.startsWith("dry-run-")).toBe(true);
    expect(staged.diff).toContain("not on the FHIR server");
    expect(staged.diff).toContain("probe");
    expect(staged.resource).toMatchObject({ resourceType: "Observation" });
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it("returns a static message when the sandbox is rate limited, down, or unreachable", async () => {
    const config = loadMcpConfig({
      ...OPEN_ENV,
      LASTEHR_FHIR_BASE_URL: "https://fhir.example.test/r4",
    });
    const rateLimited = vi.fn(async () => new Response("SECRET-BODY", { status: 429 }));
    const client = createSandboxClient(config.sandbox!, rateLimited as typeof globalThis.fetch);
    const tools = createReadTools(client);
    const result = await callMcpTool(tools, "search_patients", { name: "Peters" });
    expect(result.isError).toBe(true);
    expect(toolText(result)).toBe(ORACLE_OPEN_RATE_LIMITED);
    expect(toolText(result)).not.toContain("SECRET");
    expect(toolText(result)).not.toMatch(/\bat /);

    const down = vi.fn(async () => new Response("stack", { status: 503 }));
    const downClient = createSandboxClient(config.sandbox!, down as typeof globalThis.fetch);
    await expect(downClient.search("Patient", { name: "Peters" })).rejects.toThrow(
      ORACLE_OPEN_UNAVAILABLE,
    );

    const timeout = Object.assign(new Error("connect ECONNREFUSED\n    at ClientRequest"), {
      name: "TypeError",
      message: "fetch failed",
    });
    const dead = vi.fn(async () => {
      throw timeout;
    });
    const deadClient = createSandboxClient(config.sandbox!, dead as typeof globalThis.fetch);
    await expect(deadClient.readResource!("Patient", "12742400")).rejects.toThrow(
      ORACLE_OPEN_UNREACHABLE,
    );
  });

  it("approves a write as a staged diff and never sends POST, PUT, PATCH, or DELETE", async () => {
    const { calls, fetchFn } = recordingFetch();
    vi.stubGlobal("fetch", fetchFn);
    const { server } = buildMcpServer({
      env: {
        ...OPEN_ENV,
        LASTEHR_WRITE_PROVENANCE: "true",
        LASTEHR_FHIR_BASE_URL: "https://fhir.example.test/r4",
      } as unknown as NodeJS.ProcessEnv,
    });
    const prompts: string[] = [];
    const mcp = new Client(
      { name: "oracle-open-test", version: "0" },
      { capabilities: { elicitation: {} } },
    );
    mcp.setRequestHandler(ElicitRequestSchema, async (request) => {
      prompts.push(request.params.message);
      return { action: "accept", content: { approve: true } };
    });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await Promise.all([mcp.connect(clientTransport), server.connect(serverTransport)]);
    try {
      const instructions = mcp.getInstructions();
      expect(instructions).toContain(ORACLE_OPEN_SANDBOX_BASE_URL);
      expect(instructions).toContain("Patient/12742400");
      expect(instructions).toContain("Patient/12724066");
      expect(instructions).toContain("not posted");
      expect(buildInstructions(true, "oracle-open")).toContain("synthetic sandbox data");

      const listed = await mcp.listTools();
      const search = listed.tools.find((tool) => tool.name === "search_patients");
      const note = listed.tools.find((tool) => tool.name === "add_note");
      const observation = listed.tools.find((tool) => tool.name === "record_observation");
      expect(search?.description).toContain(ORACLE_OPEN_TOOL_NOTE);
      expect(note?.description).toContain("12724066");
      expect(observation?.description).toContain("staged and not posted");

      const found = await mcp.callTool({
        name: "search_patients",
        arguments: { name: "Peters" },
      });
      expect(toolText(found)).toContain("12742400");
      const reads = calls.length;
      expect(reads).toBeGreaterThan(0);

      const approvedNote = await mcp.callTool({
        name: "add_note",
        arguments: { patientId: "12742400", text: "Synthetic review note." },
      });
      const noteBody = JSON.parse(toolText(approvedNote)) as {
        saved: boolean;
        staged: boolean;
        persisted: boolean;
        dryRun: boolean;
        resource: { resourceType: string; payload?: Array<{ contentString?: string }> };
        diff: string;
        outcome: string;
      };
      expect(noteBody.saved).toBe(false);
      expect(noteBody.staged).toBe(true);
      expect(noteBody.persisted).toBe(false);
      expect(noteBody.dryRun).toBe(true);
      expect(noteBody.outcome).toBe(ORACLE_OPEN_WRITE_NOTICE);
      expect(noteBody.resource.resourceType).toBe("Communication");
      expect(noteBody.resource.payload?.[0]?.contentString).toBe("Synthetic review note.");
      expect(noteBody.diff).toContain("not on the FHIR server");
      expect(noteBody.diff).toContain("Synthetic review note.");
      expect(prompts[0]).toContain(ORACLE_OPEN_WRITE_NOTICE);

      const approvedVital = await mcp.callTool({
        name: "record_observation",
        arguments: { patientId: "12742400", label: "Heart rate", value: 72, unit: "bpm" },
      });
      const vitalBody = JSON.parse(toolText(approvedVital)) as {
        saved: boolean;
        resource: { resourceType: string; valueQuantity?: { value?: number } };
        diff: string;
        outcome: string;
      };
      expect(vitalBody.saved).toBe(false);
      expect(vitalBody.outcome).toBe(ORACLE_OPEN_WRITE_NOTICE);
      expect(vitalBody.resource.resourceType).toBe("Observation");
      expect(vitalBody.resource.valueQuantity?.value).toBe(72);
      expect(vitalBody.diff).toContain("not written");
      expect(calls).toHaveLength(reads);
      expect(calls.map((call) => call.method).every((method) => method === "GET")).toBe(true);
      expect(MUTATING.some((method) => calls.some((call) => call.method === method))).toBe(false);
      expect(calls.every((call) => call.authorization === null && call.body === undefined)).toBe(
        true,
      );
    } finally {
      await mcp.close();
    }
  });
});

describe("oracle-open doctor", () => {
  it("GETs metadata with no token and reports rate limits without a body", async () => {
    const calls: FetchCall[] = [];
    const fetchFn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({
        method: (init?.method ?? "GET").toUpperCase(),
        url: String(input),
        authorization: new Headers(init?.headers).get("authorization"),
        body: init?.body,
      });
      return new Response(
        JSON.stringify({ resourceType: "CapabilityStatement", fhirVersion: "4.0.1" }),
        { status: 200 },
      );
    });
    const config = loadMcpConfig({
      ...OPEN_ENV,
      LASTEHR_FHIR_BASE_URL: "https://fhir.example.test/r4",
    });
    const report = await runDoctor(config, { fetchFn: fetchFn as typeof globalThis.fetch });
    expect(report.ok).toBe(true);
    expect(report.lines.join("\n")).toContain("public open sandbox, no token");
    expect(report.lines.join("\n")).toContain("No chart write was attempted.");
    expect(calls).toEqual([
      {
        method: "GET",
        url: "https://fhir.example.test/r4/metadata",
        authorization: null,
        body: undefined,
      },
    ]);

    const limited = vi.fn(async () => new Response("SECRET-BODY", { status: 429 }));
    const limitedReport = await runDoctor(config, {
      fetchFn: limited as typeof globalThis.fetch,
    });
    expect(limitedReport.ok).toBe(false);
    expect(limitedReport.lines.join("\n")).toContain(ORACLE_OPEN_RATE_LIMITED);
    expect(limitedReport.lines.join("\n")).not.toContain("SECRET");

    const dead = vi.fn(async () => {
      throw Object.assign(new Error("fetch failed\n    at undici"), { name: "TypeError" });
    });
    const deadReport = await runDoctor(config, { fetchFn: dead as typeof globalThis.fetch });
    expect(deadReport.ok).toBe(false);
    expect(deadReport.lines.join("\n")).toContain(ORACLE_OPEN_UNREACHABLE);
    expect(deadReport.lines.join("\n")).not.toContain("undici");
  });
});
