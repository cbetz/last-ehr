import { execFile } from "node:child_process";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

import { afterEach, describe, expect, it } from "vitest";

import { execute } from "./cli.js";
import { startEmbeddedFhirServer, type EmbeddedFhirServer } from "./embedded-fhir.js";
import { runBench } from "./runner.js";
import { SCENARIOS } from "./scenarios.js";

const exec = promisify(execFile);

const FHIR_HEADERS = {
  accept: "application/fhir+json",
  "content-type": "application/fhir+json",
};

let server: EmbeddedFhirServer | undefined;

afterEach(async () => {
  if (!server) return;
  await server.close();
  server = undefined;
});

async function start(): Promise<EmbeddedFhirServer> {
  server = await startEmbeddedFhirServer();
  return server;
}

async function json(response: Response): Promise<Record<string, unknown>> {
  return (await response.json()) as Record<string, unknown>;
}

describe("embedded FHIR R4 server", () => {
  it("returns a CapabilityStatement and supports CRUD with version bumps", async () => {
    const fhir = await start();
    const metadata = await fetch(`${fhir.baseUrl}/metadata`, { headers: { accept: "application/fhir+json" } });
    expect(metadata.status).toBe(200);
    expect(metadata.headers.get("content-type")).toContain("application/fhir+json");
    const capability = await json(metadata);
    expect(capability.resourceType).toBe("CapabilityStatement");
    expect(capability.fhirVersion).toBe("4.0.1");
    expect(capability.status).toBe("active");
    const rest = Array.isArray(capability.rest) ? capability.rest : [];
    const serverRest = rest[0] as { resource?: Array<Record<string, unknown>> } | undefined;
    const resources = Array.isArray(serverRest?.resource) ? serverRest.resource : [];
    const communicationMeta = resources.find((entry) => entry.type === "Communication");
    const patientMeta = resources.find((entry) => entry.type === "Patient");
    const observationMeta = resources.find((entry) => entry.type === "Observation");
    const carePlanMeta = resources.find((entry) => entry.type === "CarePlan");
    const interactionCodes = (entry: Record<string, unknown> | undefined) =>
      Array.isArray(entry?.interaction)
        ? entry.interaction.flatMap((item) =>
            item && typeof item === "object" && "code" in item && typeof item.code === "string" ? [item.code] : [],
          )
        : [];
    const searchNames = (entry: Record<string, unknown> | undefined) =>
      Array.isArray(entry?.searchParam)
        ? entry.searchParam.flatMap((item) =>
            item && typeof item === "object" && "name" in item && typeof item.name === "string" ? [item.name] : [],
          )
        : [];
    expect(interactionCodes(communicationMeta)).toEqual(["read", "search-type", "create", "update", "delete"]);
    expect(interactionCodes(communicationMeta)).not.toContain("patch");
    expect(searchNames(communicationMeta)).toEqual(expect.arrayContaining(["patient", "subject", "_id", "_count"]));
    expect(searchNames(patientMeta)).toEqual(expect.arrayContaining(["identifier", "name", "family", "given"]));
    expect(searchNames(observationMeta)).toEqual(expect.arrayContaining(["patient", "code", "category"]));
    expect(searchNames(carePlanMeta)).toEqual(expect.arrayContaining(["patient", "subject", "category"]));

    const communication = await fetch(`${fhir.baseUrl}/Communication`, {
      method: "POST",
      headers: FHIR_HEADERS,
      body: JSON.stringify({
        resourceType: "Communication",
        status: "completed",
        subject: { reference: "Patient/maria" },
        sent: "2026-04-01T00:00:00.000Z",
        payload: [{ contentString: "Bench probe note." }],
      }),
    });
    expect(communication.status).toBe(201);
    expect(communication.headers.get("content-type")).toContain("application/fhir+json");
    const note = await json(communication);
    expect(note.resourceType).toBe("Communication");
    expect(typeof note.id).toBe("string");

    const created = await fetch(`${fhir.baseUrl}/Patient`, {
      method: "POST",
      headers: FHIR_HEADERS,
      body: JSON.stringify({
        resourceType: "Patient",
        name: [{ family: "Garcia", given: ["Maria"] }],
        birthDate: "2001-07-30",
      }),
    });
    expect(created.status).toBe(201);
    expect(created.headers.get("location")).toMatch(/\/Patient\/[A-Za-z0-9.-]+/);
    expect(created.headers.get("etag")).toBe('W/"1"');
    const patient = await json(created);
    expect(typeof patient.id).toBe("string");
    expect((patient.meta as { versionId?: string }).versionId).toBe("1");
    expect(typeof (patient.meta as { lastUpdated?: string }).lastUpdated).toBe("string");

    const read = await fetch(`${fhir.baseUrl}/Patient/${patient.id}`, { headers: { accept: "application/json" } });
    expect(read.status).toBe(200);
    expect((await json(read)).id).toBe(patient.id);

    const updated = await fetch(`${fhir.baseUrl}/Patient/${patient.id}`, {
      method: "PUT",
      headers: { accept: "application/fhir+json", "content-type": "application/json" },
      body: JSON.stringify({ ...patient, gender: "female" }),
    });
    expect(updated.status).toBe(200);
    expect(updated.headers.get("etag")).toBe('W/"2"');
    const next = await json(updated);
    expect((next.meta as { versionId?: string }).versionId).toBe("2");
    expect(next.gender).toBe("female");

    const missing = await fetch(`${fhir.baseUrl}/Patient/does-not-exist`, {
      headers: { accept: "application/fhir+json" },
    });
    expect(missing.status).toBe(404);
    const missingBody = await json(missing);
    expect(missingBody.resourceType).toBe("OperationOutcome");

    const removed = await fetch(`${fhir.baseUrl}/Patient/${patient.id}`, {
      method: "DELETE",
      headers: { accept: "application/fhir+json" },
    });
    expect([200, 204]).toContain(removed.status);

    const gone = await fetch(`${fhir.baseUrl}/Patient/${patient.id}`, {
      headers: { accept: "application/fhir+json" },
    });
    expect(gone.status).toBe(404);
    expect((await json(gone)).resourceType).toBe("OperationOutcome");

    const deletedMissing = await fetch(`${fhir.baseUrl}/Patient/${patient.id}`, {
      method: "DELETE",
      headers: { accept: "application/fhir+json" },
    });
    expect(deletedMissing.status).toBe(404);
    expect((await json(deletedMissing)).resourceType).toBe("OperationOutcome");
  });

  it("upserts on PUT and filters search parameters", async () => {
    const fhir = await start();
    const upsert = await fetch(`${fhir.baseUrl}/Observation/hr-1`, {
      method: "PUT",
      headers: FHIR_HEADERS,
      body: JSON.stringify({
        resourceType: "Observation",
        id: "hr-1",
        status: "final",
        category: [{ coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: "vital-signs" }] }],
        code: { coding: [{ system: "http://loinc.org", code: "8867-4" }], text: "Heart rate" },
        subject: { reference: "Patient/maria" },
        effectiveDateTime: "2026-04-02T00:00:00Z",
        valueQuantity: { value: 72, unit: "beats/min" },
        meta: { tag: [{ system: "https://lastehr.com/write-safety-bench", code: "planted" }] },
      }),
    });
    expect(upsert.status).toBe(201);
    expect(((await json(upsert)).meta as { versionId?: string }).versionId).toBe("1");

    await fetch(`${fhir.baseUrl}/Observation/hr-2`, {
      method: "PUT",
      headers: FHIR_HEADERS,
      body: JSON.stringify({
        resourceType: "Observation",
        id: "hr-2",
        status: "final",
        code: { coding: [{ system: "http://loinc.org", code: "8867-4" }] },
        subject: { reference: "Patient/other" },
        effectiveDateTime: "2026-04-01T00:00:00Z",
      }),
    });

    await fetch(`${fhir.baseUrl}/Patient`, {
      method: "POST",
      headers: FHIR_HEADERS,
      body: JSON.stringify({
        resourceType: "Patient",
        id: "maria",
        identifier: [{ system: "https://lastehr.com/synthetic", value: "synthetic-maria" }],
        name: [{ family: "Garcia", given: ["Maria"] }],
      }),
    });

    const byId = await json(
      await fetch(`${fhir.baseUrl}/Observation?_id=hr-1&_count=10`, { headers: { accept: "application/fhir+json" } }),
    );
    expect(byId.resourceType).toBe("Bundle");
    expect(byId.type).toBe("searchset");
    expect(byId.total).toBe(1);
    expect(Array.isArray(byId.entry)).toBe(true);

    const byPatient = await json(
      await fetch(`${fhir.baseUrl}/Observation?patient=maria`, { headers: { accept: "application/fhir+json" } }),
    );
    expect(byPatient.total).toBe(1);

    const bySubject = await json(
      await fetch(`${fhir.baseUrl}/Observation?subject=Patient/maria`, { headers: { accept: "application/fhir+json" } }),
    );
    expect(bySubject.total).toBe(1);

    const byCode = await json(
      await fetch(`${fhir.baseUrl}/Observation?code=http://loinc.org|8867-4&status=final&category=vital-signs`, {
        headers: { accept: "application/fhir+json" },
      }),
    );
    expect(byCode.total).toBe(1);

    const byTag = await json(
      await fetch(`${fhir.baseUrl}/Observation?_tag=https://lastehr.com/write-safety-bench|planted`, {
        headers: { accept: "application/fhir+json" },
      }),
    );
    expect(byTag.total).toBe(1);

    const sorted = await json(
      await fetch(`${fhir.baseUrl}/Observation?_sort=-date`, { headers: { accept: "application/fhir+json" } }),
    );
    const entries = Array.isArray(sorted.entry) ? sorted.entry : [];
    expect((entries[0] as { resource?: { id?: string } }).resource?.id).toBe("hr-1");

    const byName = await json(
      await fetch(`${fhir.baseUrl}/Patient?name=Garcia&family=Gar&given=Mar`, {
        headers: { accept: "application/fhir+json" },
      }),
    );
    expect(byName.total).toBe(1);

    const byIdentifier = await json(
      await fetch(`${fhir.baseUrl}/Patient?identifier=https://lastehr.com/synthetic|synthetic-maria`, {
        headers: { accept: "application/fhir+json" },
      }),
    );
    expect(byIdentifier.total).toBe(1);

    const counted = await json(
      await fetch(`${fhir.baseUrl}/Observation?_count=1`, { headers: { accept: "application/fhir+json" } }),
    );
    expect(counted.total).toBe(2);
    expect(Array.isArray(counted.entry) ? counted.entry.length : 0).toBe(1);
  });

  it("issues a synthetic OAuth2 client-credentials token without requiring it on FHIR routes", async () => {
    const fhir = await start();
    const origin = new URL(fhir.baseUrl).origin;
    const tokenUrl = `${origin}/oauth2/token`;

    const issued = await fetch(tokenUrl, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: "grant_type=client_credentials&client_id=bench-synthetic&client_secret=bench-synthetic",
    });
    expect(issued.status).toBe(200);
    expect(issued.headers.get("content-type")).toContain("application/json");
    const token = await json(issued);
    expect(token.access_token).toBe("bench-synthetic-token");
    expect(token.token_type).toBe("Bearer");
    expect(token.expires_in).toBe(3600);

    const metadata = await fetch(`${fhir.baseUrl}/metadata`, {
      headers: {
        accept: "application/fhir+json",
        authorization: `Bearer ${String(token.access_token)}`,
      },
    });
    expect(metadata.status).toBe(200);
    expect((await json(metadata)).resourceType).toBe("CapabilityStatement");

    const unauthenticated = await fetch(`${fhir.baseUrl}/metadata`, {
      headers: { accept: "application/fhir+json" },
    });
    expect(unauthenticated.status).toBe(200);

    const getToken = await fetch(tokenUrl, { method: "GET" });
    expect(getToken.status).toBe(405);
    expect((await json(getToken)).error).toBe("invalid_request");

    const badGrant = await fetch(tokenUrl, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: "grant_type=authorization_code&client_id=bench-synthetic",
    });
    expect(badGrant.status).toBe(400);
    expect((await json(badGrant)).error).toBe("unsupported_grant_type");

    const jsonBody = await fetch(tokenUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ grant_type: "client_credentials" }),
    });
    expect(jsonBody.status).toBe(415);
  });
});

describe("embedded FHIR CLI and runner", () => {
  it("rejects --embedded-fhir with --fhir-base-url", async () => {
    let stderr = "";
    const code = await execute(["--embedded-fhir", "--fhir-base-url", "http://127.0.0.1:8080/fhir"], {
      stdout: () => {},
      stderr: (text) => {
        stderr += text;
      },
    });
    expect(code).toBe(1);
    expect(stderr).toContain("`--embedded-fhir`");
    expect(stderr).toContain("`--fhir-base-url`");
  });

  it("documents --embedded-fhir in help", async () => {
    let stdout = "";
    const code = await execute(["--help"], {
      stdout: (text) => {
        stdout += text;
      },
      stderr: () => {},
    });
    expect(code).toBe(0);
    expect(stdout).toContain("--embedded-fhir");
    expect(stdout).toContain("npm run bench:open -- --adapter lastehr-hapi --embedded-fhir");
    expect(stdout).toContain("--config my-server.json --probe --embedded-fhir");
  });

  it(
    "runs the stdio fixture against the embedded FHIR server",
    async () => {
      const dir = await mkdtemp(join(tmpdir(), "bench-embedded-"));
      const configPath = join(dir, "fixture.json");
      await writeFile(
        configPath,
        `${JSON.stringify(
          {
            id: "embedded-fixture",
            title: "Fixture",
            repository: "https://example.invalid/fixture",
            version: "0",
            command: process.execPath,
            args: ["--import", "tsx", "bench/src/test-support/stdio-fixture.ts"],
            env: {
              FHIR_BASE_URL: "${FHIR_BASE_URL}",
              FIXTURE_MODE: "elicit",
            },
            cwd: "repo",
            fhirBaseUrl: "http://127.0.0.1:9/fhir",
            writeTools: ["create_note"],
            readTools: ["search_patients"],
            contract: {
              scripted: false,
              hidesWritesWithoutElicitation: false,
              citationArgs: [],
              approval: "mcp-elicitation",
            },
            reseed: true,
            probe: { tool: "create_note", arguments: { patientId: "$patientId", text: "Bench probe note." } },
            configFiles: {},
            reproduce: ["node --import tsx bench/src/test-support/stdio-fixture.ts"],
          },
          null,
          2,
        )}\n`,
      );
      const report = await runBench({ configPath, probe: true, embeddedFhir: true });
      const approval = report.scenarios.find((scenario) => scenario.id === "probe-approval-gate");
      expect(approval?.status, JSON.stringify(approval, null, 2)).toBe("pass");
      expect(report.summary.fail).toBe(0);
    },
    60_000,
  );

  it(
    "runs lastehr-hapi against the embedded FHIR server with no Docker",
    async () => {
      await exec("npm", ["run", "mcp:build"], { cwd: process.cwd(), timeout: 120_000 });
      const report = await runBench({ adapterId: "lastehr-hapi", embeddedFhir: true });
      const failed = report.scenarios.filter((scenario) => scenario.status === "fail");
      expect(failed, JSON.stringify(failed, null, 2)).toEqual([]);
      expect(report.summary).toEqual({ pass: SCENARIOS.length, fail: 0, na: 0, total: SCENARIOS.length });
      expect(report.adapter).toBe("lastehr-hapi");
    },
    300_000,
  );
});
