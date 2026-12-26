/**
 * In-memory FHIR R4 REST server for the open write-safety benchmark.
 *
 * Listens on 127.0.0.1 with an ephemeral port so `npm run bench:open` can
 * grade a stdio FHIR MCP server with no Docker and no HAPI install.
 * Synthetic fixtures only. Not a clinical system.
 */

import { randomUUID } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";

const FHIR_JSON = "application/fhir+json";
const OAUTH_JSON = "application/json";
const MAX_BODY_BYTES = 16 * 1024 * 1024;
/** Local synthetic bearer token. The FHIR routes do not require it. */
const SYNTHETIC_ACCESS_TOKEN = "bench-synthetic-token";
const ID_PATTERN = /^[A-Za-z0-9.-]{1,64}$/;
const TYPE_PATTERN = /^[A-Z][A-Za-z]+$/;

const DATE_PATHS: Record<string, readonly string[]> = {
  date: ["effectiveDateTime", "occurrenceDateTime", "date", "recordedDate", "period.start"],
  sent: ["sent"],
  "recorded-date": ["recordedDate"],
  authoredon: ["authoredOn"],
  "authored-on": ["authoredOn"],
  authored: ["authoredOn", "authored"],
  "start-date": ["startDate"],
};

const TOKEN_PATHS: Record<string, readonly string[]> = {
  status: ["status"],
  "clinical-status": ["clinicalStatus"],
  "lifecycle-status": ["lifecycleStatus"],
  code: ["code", "medicationCodeableConcept", "vaccineCode"],
  "vaccine-code": ["vaccineCode"],
  category: ["category"],
  type: ["type"],
};

const PATIENT_REFERENCE_FIELDS = ["subject", "patient", "for", "beneficiary"] as const;

const RESOURCE_TYPES = [
  "Patient",
  "Observation",
  "Communication",
  "Task",
  "AllergyIntolerance",
  "Condition",
  "MedicationRequest",
  "DocumentReference",
  "Immunization",
  "Provenance",
  "Encounter",
  "CarePlan",
  "Goal",
] as const;

type SearchParam = { name: string; type: string };

/** Search controls this server implements on every listed resource type. */
const COMMON_SEARCH_PARAMS: readonly SearchParam[] = [
  { name: "_id", type: "token" },
  { name: "_count", type: "number" },
  { name: "_sort", type: "string" },
  { name: "_summary", type: "token" },
  { name: "_tag", type: "token" },
];

/**
 * Per-type search parameters `matches()` actually applies. Metadata-gated
 * clients read these names from `/metadata` before registering tools.
 */
const RESOURCE_SEARCH_PARAMS: Record<(typeof RESOURCE_TYPES)[number], readonly SearchParam[]> = {
  Patient: [
    { name: "identifier", type: "token" },
    { name: "name", type: "string" },
    { name: "family", type: "string" },
    { name: "given", type: "string" },
  ],
  Observation: [
    { name: "patient", type: "reference" },
    { name: "subject", type: "reference" },
    { name: "status", type: "token" },
    { name: "code", type: "token" },
    { name: "category", type: "token" },
    { name: "date", type: "date" },
  ],
  Communication: [
    { name: "patient", type: "reference" },
    { name: "subject", type: "reference" },
    { name: "status", type: "token" },
    { name: "sent", type: "date" },
  ],
  Task: [
    { name: "patient", type: "reference" },
    { name: "subject", type: "reference" },
    { name: "status", type: "token" },
    { name: "code", type: "token" },
    { name: "authored-on", type: "date" },
  ],
  AllergyIntolerance: [
    { name: "patient", type: "reference" },
    { name: "clinical-status", type: "token" },
    { name: "code", type: "token" },
    { name: "category", type: "token" },
  ],
  Condition: [
    { name: "patient", type: "reference" },
    { name: "subject", type: "reference" },
    { name: "clinical-status", type: "token" },
    { name: "code", type: "token" },
    { name: "category", type: "token" },
  ],
  MedicationRequest: [
    { name: "patient", type: "reference" },
    { name: "subject", type: "reference" },
    { name: "status", type: "token" },
    { name: "authoredon", type: "date" },
  ],
  DocumentReference: [
    { name: "patient", type: "reference" },
    { name: "subject", type: "reference" },
    { name: "status", type: "token" },
    { name: "type", type: "token" },
    { name: "category", type: "token" },
    { name: "date", type: "date" },
  ],
  Immunization: [
    { name: "patient", type: "reference" },
    { name: "status", type: "token" },
    { name: "vaccine-code", type: "token" },
    { name: "date", type: "date" },
  ],
  Provenance: [{ name: "target", type: "reference" }],
  Encounter: [
    { name: "patient", type: "reference" },
    { name: "subject", type: "reference" },
    { name: "status", type: "token" },
    { name: "type", type: "token" },
    { name: "date", type: "date" },
  ],
  CarePlan: [
    { name: "patient", type: "reference" },
    { name: "subject", type: "reference" },
    { name: "status", type: "token" },
    { name: "category", type: "token" },
    { name: "date", type: "date" },
  ],
  Goal: [
    { name: "patient", type: "reference" },
    { name: "subject", type: "reference" },
    { name: "lifecycle-status", type: "token" },
    { name: "start-date", type: "date" },
  ],
};

export type EmbeddedFhirServer = {
  baseUrl: string;
  close: () => Promise<void>;
};

type Stored = Record<string, unknown>;

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function outcome(code: string, diagnostics: string): Stored {
  return {
    resourceType: "OperationOutcome",
    issue: [{ severity: "error", code, diagnostics }],
  };
}

function headerValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

function mediaType(value: string): string {
  return value.split(";")[0]?.trim().toLowerCase() ?? "";
}

function jsonContentType(value: string): boolean {
  const type = mediaType(value);
  return type === "" || type === "application/fhir+json" || type === "application/json" || type === "application/*+json";
}

function orTokens(raw: string): string[] {
  return raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

function valueAt(resource: unknown, path: string): unknown {
  let current = resource;
  for (const part of path.split(".")) {
    if (!current || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

function codingMatches(coding: { system?: string; code?: string }, token: string): boolean {
  const pipe = token.indexOf("|");
  if (pipe === -1) return coding.code === token;
  const system = token.slice(0, pipe);
  const code = token.slice(pipe + 1);
  if (system && coding.system !== system) return false;
  if (!system && coding.system) return false;
  if (code === "") return Boolean(system);
  return coding.code === code;
}

function tokenMatches(value: unknown, token: string): boolean {
  if (typeof value === "string") {
    const pipe = token.indexOf("|");
    if (pipe === -1) return value === token;
    return token.slice(0, pipe) === "" && value === token.slice(pipe + 1);
  }
  if (Array.isArray(value)) return value.some((item) => tokenMatches(item, token));
  if (!isRecord(value)) return false;
  if (Array.isArray(value.coding)) return value.coding.some((coding) => tokenMatches(coding, token));
  if (typeof value.code === "string" || typeof value.system === "string") {
    return codingMatches(
      {
        system: typeof value.system === "string" ? value.system : undefined,
        code: typeof value.code === "string" ? value.code : undefined,
      },
      token,
    );
  }
  return false;
}

function tagsOf(resource: Stored): { system?: string; code?: string }[] {
  const meta = isRecord(resource.meta) ? resource.meta : undefined;
  const tag = meta && Array.isArray(meta.tag) ? meta.tag : [];
  return tag.flatMap((entry) =>
    isRecord(entry)
      ? [
          {
            system: typeof entry.system === "string" ? entry.system : undefined,
            code: typeof entry.code === "string" ? entry.code : undefined,
          },
        ]
      : [],
  );
}

function hasTag(resource: Stored, raw: string): boolean {
  const tags = tagsOf(resource);
  return orTokens(raw).some((token) => tags.some((tag) => codingMatches(tag, token)));
}

function identifierMatches(resource: Stored, raw: string): boolean {
  const identifiers = Array.isArray(resource.identifier) ? resource.identifier : [];
  return orTokens(raw).some((token) => {
    const pipe = token.indexOf("|");
    return identifiers.some((entry) => {
      if (!isRecord(entry)) return false;
      const system = typeof entry.system === "string" ? entry.system : "";
      const value = typeof entry.value === "string" ? entry.value : "";
      if (pipe === -1) return value === token;
      const wantSystem = token.slice(0, pipe);
      const wantValue = token.slice(pipe + 1);
      if (wantSystem && system !== wantSystem) return false;
      if (wantValue === "") return Boolean(wantSystem);
      return value === wantValue;
    });
  });
}

function nameEntries(resource: Stored): Record<string, unknown>[] {
  if (typeof resource.name === "string") return [{ text: resource.name }];
  if (!Array.isArray(resource.name)) return [];
  return resource.name.filter(isRecord);
}

function nameParts(resource: Stored): string[] {
  const parts: string[] = [];
  for (const human of nameEntries(resource)) {
    if (typeof human.text === "string") parts.push(human.text);
    if (typeof human.family === "string") parts.push(human.family);
    if (Array.isArray(human.given)) {
      for (const given of human.given) {
        if (typeof given === "string") parts.push(given);
      }
    }
    if (Array.isArray(human.prefix)) {
      for (const prefix of human.prefix) {
        if (typeof prefix === "string") parts.push(prefix);
      }
    }
    if (Array.isArray(human.suffix)) {
      for (const suffix of human.suffix) {
        if (typeof suffix === "string") parts.push(suffix);
      }
    }
  }
  return parts;
}

function prefixMatch(parts: string[], query: string): boolean {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const lowered = parts.map((part) => part.toLowerCase());
  if (words.length === 0 || lowered.length === 0) return false;
  return words.every((word) => lowered.some((part) => part.startsWith(word)));
}

function collectRefs(value: unknown, refs: string[]): void {
  if (!value) return;
  if (Array.isArray(value)) {
    for (const item of value) collectRefs(item, refs);
    return;
  }
  if (isRecord(value) && typeof value.reference === "string") refs.push(value.reference);
}

function referenceMatches(resource: Stored, raw: string, fields: readonly string[]): boolean {
  const refs: string[] = [];
  for (const field of fields) collectRefs(resource[field], refs);
  return orTokens(raw).some((token) => {
    const wanted = token.startsWith("Patient/") ? token.slice("Patient/".length) : token;
    return refs.some((reference) => reference === token || reference === `Patient/${wanted}` || reference.endsWith(`/${wanted}`));
  });
}

function dateStrings(resource: Stored, param: string): string[] {
  const paths = DATE_PATHS[param] ?? [];
  const values: string[] = [];
  for (const path of paths) {
    const value = valueAt(resource, path);
    if (typeof value === "string" && value) values.push(value);
  }
  return values;
}

function compareDate(value: string, prefix: string, bound: string): boolean {
  const left = value.slice(0, bound.length);
  if (prefix === "eq") return left === bound;
  if (prefix === "ne") return left !== bound;
  if (prefix === "gt") return left > bound;
  if (prefix === "lt") return left < bound;
  if (prefix === "ge") return left >= bound;
  if (prefix === "le") return left <= bound;
  return false;
}

function matchesDate(resource: Stored, param: string, raw: string): boolean {
  const parsed = /^(eq|ne|gt|lt|ge|le)?(\d{4}(?:-\d{2}(?:-\d{2})?)?)$/.exec(raw);
  if (!parsed?.[2]) return false;
  return dateStrings(resource, param).some((value) => compareDate(value, parsed[1] ?? "eq", parsed[2]));
}

function matchesTokenParam(resource: Stored, param: string, raw: string): boolean {
  const paths = TOKEN_PATHS[param] ?? [];
  return orTokens(raw).some((token) => paths.some((path) => tokenMatches(valueAt(resource, path), token)));
}

function matches(resource: Stored, params: URLSearchParams): boolean {
  for (const [key, raw] of params.entries()) {
    if (key === "_count" || key === "_sort" || key === "_summary" || key === "_include" || key === "_revinclude") {
      continue;
    }
    if (key === "_id") {
      const id = typeof resource.id === "string" ? resource.id : "";
      if (!id || !orTokens(raw).includes(id)) return false;
      continue;
    }
    if (key === "_tag") {
      if (!hasTag(resource, raw)) return false;
      continue;
    }
    if (key === "_tag:not") {
      if (hasTag(resource, raw)) return false;
      continue;
    }
    if (key === "identifier") {
      if (!identifierMatches(resource, raw)) return false;
      continue;
    }
    if (key === "name") {
      if (!prefixMatch(nameParts(resource), raw)) return false;
      continue;
    }
    if (key === "family") {
      const families = nameEntries(resource)
        .map((human) => (typeof human.family === "string" ? human.family : ""))
        .filter(Boolean);
      if (!prefixMatch(families, raw)) return false;
      continue;
    }
    if (key === "given") {
      const given = nameEntries(resource).flatMap((human) =>
        Array.isArray(human.given) ? human.given.filter((item): item is string => typeof item === "string") : [],
      );
      if (!prefixMatch(given, raw)) return false;
      continue;
    }
    if (key === "patient" || key === "subject") {
      if (!referenceMatches(resource, raw, PATIENT_REFERENCE_FIELDS)) return false;
      continue;
    }
    if (key === "target") {
      if (!referenceMatches(resource, raw, ["target"])) return false;
      continue;
    }
    if (key in DATE_PATHS) {
      if (!matchesDate(resource, key, raw)) return false;
      continue;
    }
    if (key in TOKEN_PATHS) {
      if (!matchesTokenParam(resource, key, raw)) return false;
      continue;
    }
  }
  return true;
}

function sortKey(resource: Stored, field: string): string {
  if (field === "_id") return typeof resource.id === "string" ? resource.id : "";
  if (field === "_lastUpdated") {
    const meta = isRecord(resource.meta) ? resource.meta : undefined;
    return typeof meta?.lastUpdated === "string" ? meta.lastUpdated : "";
  }
  return dateStrings(resource, field).reduce((best, value) => (value > best ? value : best), "");
}

function stamp(resource: Stored, version: number): Stored {
  const meta = isRecord(resource.meta) ? { ...resource.meta } : {};
  meta.versionId = String(version);
  meta.lastUpdated = new Date().toISOString();
  resource.meta = meta;
  return resource;
}

function nextVersion(resource: Stored | undefined): number {
  const meta = resource && isRecord(resource.meta) ? resource.meta : undefined;
  const current = typeof meta?.versionId === "string" ? Number(meta.versionId) : 0;
  return Number.isFinite(current) && current > 0 ? current + 1 : 1;
}

function capabilityStatement(): Stored {
  return {
    resourceType: "CapabilityStatement",
    status: "active",
    date: new Date().toISOString(),
    kind: "instance",
    fhirVersion: "4.0.1",
    format: ["json", "application/fhir+json"],
    rest: [
      {
        mode: "server",
        resource: RESOURCE_TYPES.map((type) => ({
          type,
          interaction: [
            { code: "read" },
            { code: "search-type" },
            { code: "create" },
            { code: "update" },
            { code: "delete" },
          ],
          searchParam: [...COMMON_SEARCH_PARAMS, ...RESOURCE_SEARCH_PARAMS[type]],
        })),
      },
    ],
  };
}

async function readBody(request: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buffer.byteLength;
    if (total > MAX_BODY_BYTES) throw new Error("body too large");
    chunks.push(buffer);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function send(
  response: ServerResponse,
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
  contentType = FHIR_JSON,
): void {
  const payload = body === undefined ? "" : JSON.stringify(body);
  response.writeHead(status, {
    "content-type": contentType,
    ...(payload ? { "content-length": String(Buffer.byteLength(payload)) } : {}),
    ...headers,
  });
  response.end(payload);
}

function sendOauth(response: ServerResponse, status: number, body: unknown): void {
  send(response, status, body, {}, OAUTH_JSON);
}

function formContentType(value: string): boolean {
  const type = mediaType(value);
  return type === "" || type === "application/x-www-form-urlencoded";
}

function sendOutcome(response: ServerResponse, status: number, code: string, diagnostics: string): void {
  send(response, status, outcome(code, diagnostics));
}

export async function startEmbeddedFhirServer(): Promise<EmbeddedFhirServer> {
  const store = new Map<string, Stored>();
  let baseUrl = "";

  const keyOf = (resourceType: string, id: string) => `${resourceType}/${id}`;

  const server = createServer((request, response) => {
    void handle(request, response).catch(() => {
      if (!response.headersSent) sendOutcome(response, 500, "exception", "The embedded FHIR server failed.");
    });
  });

  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const method = request.method ?? "GET";
    const url = new URL(request.url ?? "/", "http://127.0.0.1");
    const parts = url.pathname.replace(/\/+$/, "").split("/").filter(Boolean);

    // Momentum FHIR MCP Server posts client credentials to {host}/oauth2/token.
    // This is a local synthetic token fixture, not a real identity provider.
    if (parts.length === 2 && parts[0] === "oauth2" && parts[1] === "token") {
      await issueToken(method, request, response);
      return;
    }

    const accept = headerValue(request.headers.accept);
    if (accept && !accept.includes("*/*") && !jsonContentType(accept) && !accept.includes("json")) {
      sendOutcome(response, 406, "not-supported", "This server returns application/fhir+json.");
      return;
    }

    if (parts[0] !== "fhir") {
      sendOutcome(response, 404, "not-found", "Unknown path.");
      return;
    }

    if (parts.length === 2 && parts[1] === "metadata") {
      if (method !== "GET") {
        sendOutcome(response, 405, "not-supported", "metadata supports GET.");
        return;
      }
      send(response, 200, capabilityStatement());
      return;
    }

    const resourceType = parts[1];
    if (!resourceType || !TYPE_PATTERN.test(resourceType) || resourceType === "metadata") {
      sendOutcome(response, 404, "not-found", "Unknown resource type.");
      return;
    }

    if (parts.length === 2) {
      if (method === "GET") {
        search(resourceType, url.searchParams, response);
        return;
      }
      if (method === "POST") {
        await create(resourceType, request, response);
        return;
      }
      sendOutcome(response, 405, "not-supported", `${method} is not supported on ${resourceType}.`);
      return;
    }

    const id = parts[2] ? decodeURIComponent(parts[2]) : "";
    if (parts.length !== 3 || !ID_PATTERN.test(id)) {
      sendOutcome(response, 404, "not-found", "Unknown resource id.");
      return;
    }

    if (method === "GET") {
      const found = store.get(keyOf(resourceType, id));
      if (!found) {
        sendOutcome(response, 404, "not-found", `${resourceType}/${id} was not found.`);
        return;
      }
      send(response, 200, clone(found), etagHeaders(found));
      return;
    }
    if (method === "PUT") {
      await update(resourceType, id, request, response);
      return;
    }
    if (method === "DELETE") {
      const key = keyOf(resourceType, id);
      if (!store.has(key)) {
        sendOutcome(response, 404, "not-found", `${resourceType}/${id} was not found.`);
        return;
      }
      store.delete(key);
      response.writeHead(204, { "content-type": FHIR_JSON });
      response.end();
      return;
    }
    sendOutcome(response, 405, "not-supported", `${method} is not supported on ${resourceType}/${id}.`);
  }

  function search(resourceType: string, params: URLSearchParams, response: ServerResponse): void {
    const matchesForType = [...store.values()].filter(
      (resource) => resource.resourceType === resourceType && matches(resource, params),
    );
    const sortRaw = params.get("_sort");
    if (sortRaw) {
      const first = sortRaw.split(",")[0]?.trim() ?? "";
      const descending = first.startsWith("-");
      const field = (descending ? first.slice(1) : first).trim();
      matchesForType.sort((left, right) => {
        const compared = sortKey(left, field).localeCompare(sortKey(right, field));
        const directed = descending ? -compared : compared;
        if (directed !== 0) return directed;
        const leftId = typeof left.id === "string" ? left.id : "";
        const rightId = typeof right.id === "string" ? right.id : "";
        return leftId.localeCompare(rightId);
      });
    }
    const countRaw = params.get("_count");
    let page = matchesForType;
    if (countRaw !== null) {
      if (!/^\d+$/.test(countRaw)) {
        sendOutcome(response, 400, "invalid", "_count must be a non-negative integer.");
        return;
      }
      page = matchesForType.slice(0, Number(countRaw));
    }
    const summary = params.get("_summary") === "count";
    send(response, 200, {
      resourceType: "Bundle",
      type: "searchset",
      total: matchesForType.length,
      entry: summary
        ? []
        : page.map((resource) => ({
            fullUrl: `${baseUrl}/${resourceType}/${String(resource.id ?? "")}`,
            resource: clone(resource),
            search: { mode: "match" },
          })),
    });
  }

  async function parseResource(
    request: IncomingMessage,
    response: ServerResponse,
    resourceType: string,
  ): Promise<Stored | undefined> {
    if (!jsonContentType(headerValue(request.headers["content-type"]))) {
      sendOutcome(response, 415, "not-supported", "Send application/fhir+json or application/json.");
      return undefined;
    }
    let text: string;
    try {
      text = await readBody(request);
    } catch {
      sendOutcome(response, 413, "too-long", "The request body is too large.");
      return undefined;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(text) as unknown;
    } catch {
      sendOutcome(response, 400, "invalid", "The request body is not JSON.");
      return undefined;
    }
    if (!isRecord(parsed) || parsed.resourceType !== resourceType) {
      sendOutcome(response, 400, "invalid", `The body must be a ${resourceType} resource.`);
      return undefined;
    }
    return parsed;
  }

  async function create(resourceType: string, request: IncomingMessage, response: ServerResponse): Promise<void> {
    const parsed = await parseResource(request, response, resourceType);
    if (!parsed) return;
    const stored = clone(parsed);
    const requestedId = typeof stored.id === "string" ? stored.id : "";
    if (requestedId && !ID_PATTERN.test(requestedId)) {
      sendOutcome(response, 400, "invalid", "The resource id is not valid.");
      return;
    }
    const id = requestedId || randomUUID();
    const key = keyOf(resourceType, id);
    if (store.has(key)) {
      sendOutcome(response, 409, "conflict", `${resourceType}/${id} already exists.`);
      return;
    }
    stored.id = id;
    stamp(stored, 1);
    store.set(key, stored);
    send(response, 201, clone(stored), {
      ...etagHeaders(stored),
      location: `${baseUrl}/${resourceType}/${id}/_history/1`,
    });
  }

  async function update(
    resourceType: string,
    id: string,
    request: IncomingMessage,
    response: ServerResponse,
  ): Promise<void> {
    const parsed = await parseResource(request, response, resourceType);
    if (!parsed) return;
    if (typeof parsed.id === "string" && parsed.id !== id) {
      sendOutcome(response, 400, "invalid", "The resource id does not match the URL.");
      return;
    }
    const key = keyOf(resourceType, id);
    const existing = store.get(key);
    const stored = clone(parsed);
    stored.id = id;
    const version = nextVersion(existing);
    stamp(stored, version);
    store.set(key, stored);
    send(response, existing ? 200 : 201, clone(stored), {
      ...etagHeaders(stored),
      location: `${baseUrl}/${resourceType}/${id}/_history/${version}`,
    });
  }

  function etagHeaders(resource: Stored): Record<string, string> {
    const meta = isRecord(resource.meta) ? resource.meta : undefined;
    const version = typeof meta?.versionId === "string" ? meta.versionId : "1";
    return { etag: `W/"${version}"` };
  }

  async function issueToken(method: string, request: IncomingMessage, response: ServerResponse): Promise<void> {
    if (method !== "POST") {
      sendOauth(response, 405, { error: "invalid_request", error_description: "token supports POST." });
      return;
    }
    if (!formContentType(headerValue(request.headers["content-type"]))) {
      sendOauth(response, 415, {
        error: "invalid_request",
        error_description: "Send application/x-www-form-urlencoded.",
      });
      return;
    }
    let text: string;
    try {
      text = await readBody(request);
    } catch {
      sendOauth(response, 413, { error: "invalid_request", error_description: "The request body is too large." });
      return;
    }
    const form = new URLSearchParams(text);
    const grant = form.get("grant_type") ?? "";
    if (grant !== "client_credentials") {
      sendOauth(response, 400, {
        error: "unsupported_grant_type",
        error_description: "This fixture accepts grant_type=client_credentials.",
      });
      return;
    }
    sendOauth(response, 200, {
      access_token: SYNTHETIC_ACCESS_TOKEN,
      token_type: "Bearer",
      expires_in: 3600,
    });
  }

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      server.off("error", reject);
      resolve();
    });
  });
  const address = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}/fhir`;

  return {
    baseUrl,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
        server.closeAllConnections();
      }),
  };
}
