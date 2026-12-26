# Last EHR Roadmap

Last EHR is an open-source agent layer over a FHIR backend. It gives an agent
chart-reading tools that report incomplete results and write tools that require
human approval. The goal is a small application that teams can inspect, run on
synthetic data, and adapt to their own backend.

This roadmap records what has shipped, the remaining gaps, and where
contributors can help. The project is alpha; interfaces can change.

## Current focus

### 1. Chart read breadth and honesty

The read surface is a first-class goal, counted in
[docs/fhir-coverage.md](./docs/fhir-coverage.md) rather than implied: 25 of US
Core 9.0.0's 27 readable resource types, across 23 patient-scoped sections,
with references followed for authors, encounter, facility, and provenance.
Every honesty property there — truncation measured at the server window, a
coded miss reported as unmatched rather than absent, a refused filter refused
with its legal values — came from a real false negative found against a live
server, and each is a test, not best-effort behavior.

What is still missing, in priority order:

- **Terminology beyond vitals.** A measurement name resolves to LOINC through a
  pinned table; problems, medications, and vaccines resolve to nothing, so an
  uncoded immunization cannot be found by code. Each addition means curating a
  clinical code set, where a wrong entry is a false negative on a chart.
- **Medication and PractitionerRole**, the 2 remaining US Core types. Both need
  no new mechanism — only data that models them as references rather than
  inline codeable concepts.
- **Laboratory coding.** No `laboratory` category is ever asserted, because the
  agent cannot tell a lab from a vital by label alone.

Deliberately not planned: result paging (a filter answers exactly what paging
would brute-force) and unscoped cross-patient reads (every read is scoped to
one patient). Both are argued in the coverage doc; revisiting either means
answering that argument, not just adding a parameter.

### 2. Demo-to-local adoption

- Keep the hosted demo no-signup and synthetic-data only.
- Make the first demo path reach the approval gate in one click.
- Keep the HAPI FHIR local path working end to end.
- Keep the packaged Docker demo in sync with the local quickstart.
- Track where evaluators drop off: demo start, first tool call, first approval,
  local quickstart, and GitHub/docs handoff.

### 3. Backend portability

The `FhirBackend` interface is the main extension point. Medplum works today
for authenticated use; local HAPI, Firely Server (`FHIR_BACKEND=firely`), and
Aidbox (`FHIR_BACKEND=aidbox`) are verified synthetic-evaluation adapters,
each with contract tests, a setup note, and an honest auth/tenant caveat in
[docs/adapters.md](./docs/adapters.md).

Shipped: a demo **backend picker** (choose the EHR under the live agent, per
session) and an **under-the-hood panel** streaming the agent's FHIR
operations — both self-hosters-first and off by default; see the
[support matrix](./docs/support.md) for the eligibility rules. The hosted
demo stays Medplum-only until a second operator-owned, seeded backend
exists. Adapter status:

- Oystehr — verified synthetic-evaluation adapter (contract 5/5, safety
  eval 7/7 against a developer sandbox, 2026-07-21; [#122](https://github.com/cbetz/last-ehr/pull/122))
- OpenEMR FHIR API — no-go for now: the write surface cannot satisfy the
  tool contract (no Communication resource, no Observation create, no FHIR
  delete, meta.tag discarded on create). Evidence and reopen criteria in
  [#123](https://github.com/cbetz/last-ehr/issues/123).
- Epic sandbox and Oracle Health — flag-gated
  (`LASTEHR_EXPERIMENTAL_FHIR_ADAPTERS`) sandbox adapters with SMART
  Backend Services auth, an approval-time vendor profile, and read-back
  after a proven Observation create (2026-11-04, synthetic patients).
  Not demo-eligible: the sandboxes do not support delete, so writes
  persist and the safety eval cannot clean up. The open Oracle host
  stays read-only. Evidence in
  [docs/adapters/epic-cerner.md](./docs/adapters/epic-cerner.md).

### 3.1 Synthetic workflow evidence

The [FHIR Agent Safety Eval](./docs/evals.md) creates and deletes disposable
charts, verifies the web-agent proposal/approval and denial mechanics, and
emits a scrubbed report. It is not a clinical, authorization, or compliance
certification.

Adapter sandboxes now run the same evaluator directly
(`npm run eval -- --backend <name> --base-url <url> --confirm-synthetic`);
the Firely and Aidbox adapters were verified this way, and the
[support matrix](./docs/support.md) records each verified integration's auth
mode and boundary. Still ahead: pinning each entry to a backend version, Last
EHR revision, report/CI link, and retest date.

### 4. Safer approval workflows

Approval-gated writes are the wedge. Shipped so far: the approval card shows
the exact proposed fields with a FHIR-shaped preview, and deployments can opt
into a [rejected-proposal audit trail](./docs/approval-gates.md)
(`LASTEHR_AUDIT_REJECTED_PROPOSALS`) that records a FHIR AuditEvent per
denial. Deny-only policy hooks can also block proposals before review or
commit; they never bypass approval. Near-term work:

- Support cancel/retry flows that are easy to understand.
- Explore editable proposals without weakening the "what you see is what saves"
  rule.
- Extend policy configuration by resource type, project, environment,
  or SMART scope while retaining explicit approval for every write.

The checkout-only [Assistant Work Lab](./docs/assistant-work.md) adds a
different approval lifecycle: a model drafts a synthetic Task, Last persists
the proposal, a separate reviewer decides, and an independent FHIR read
establishes the result. Its [Work MCP connector](./docs/work-mcp.md) lets an
external assistant read that bounded fixture, submit work, disconnect, and
return with a Work ID. These are ordinary MCP tools over Last's durable
state, not an implementation of the MCP Tasks extension. This lab remains
local and synthetic-only. A real Claude Code client has read and proposed,
exited before a separate test-reviewer browser approved, and returned in a
fresh process for the verified FHIR receipt; the
[acceptance record](./docs/evidence/work-mcp-2026-10-23.md) distinguishes that
native-client run from deterministic automated checks.

The [hosted synthetic Work service](./docs/hosted-work.md) adds authenticated
HTTP MCP and a separate OIDC reviewer on a single replica. In the
[Grok Bot pilot](./docs/grok-bot.md), the assistant drafted a follow-up,
a human approved it in Last and the assistant retrieved the verified receipt.
That test covered one configuration. Token renewal remains unverified.

The next proposed experiment asks who took responsibility after the save.
Try a synthetic handoff in a receiving team's existing queue, verify the
difference between assignment and explicit acceptance, then check what
a second authorized assistant can recover. Keep clinical data out of the
experiment. See the [public roadmap](https://www.lastehr.com/roadmap) for the proposed workflow.

### 5. More useful clinical tools

The agent is narrow by default, not by ceiling: a deployment should have to opt
into reach, and the catalog should grow in well-reviewed steps rather than as
demo features:

- Task creation is shipped; task assignment remains ahead
- Encounter-scoped notes
- Better Observation coding and unit normalization — done for vitals (LOINC + UCUM from a pinned table, `packages/mcp/src/vitals.ts`); laboratory results and medication/condition coding remain
- Condition/MedicationRequest write experiments behind stricter gates

Shipped: `read_chart_section`, one policy-checked bounded read tool
(allowlisted resource types, forced patient scoping, code/date filters,
capped counts — the tool builds the query, never the model), covering the
DocumentReference, Goal, and CarePlan read items above plus temporal
queries like "blood pressure over six months".

High-risk writes should not be added as a casual demo feature.

### 6. MCP as a serious interface

`@lastehr/mcp` was permanently read-only in the `0.1.x` line because there
was no Last EHR approval card in an MCP host. MCP's elicitation feature is
that reviewable confirmation protocol, and `0.2.0` ships proposal-shaped
writes behind it: opt-in (`LASTEHR_MCP_WRITES=proposal`), capability-gated
fail-closed, human-approved per action, tagged for audit. Read-only remains
the default forever. `0.4.0` adds an opt-in remote (HTTP) transport as an
OAuth resource server with a per-caller FHIR credential, so a hosted agent can
reach the server without this layer ever holding a shared credential
([docs/remote-mcp.md](./docs/remote-mcp.md)). A reproducible evaluation harness
now combines real Keycloak authorization-code/PKCE login, Medplum token
exchange, a public-HTTPS UserInfo bridge and the real MCP SDK. All 18 checks
[passed on 2026-10-22](./docs/evidence/remote-mcp-2026-10-22.json) on clean source
`e970461a0de6786ac8954966ce0bcc8a40731b69`. The fixture keeps Medplum's
unsafe-outbound override disabled and uses loopback HTTP for login and MCP,
with scripted SDK approval decisions. Keycloak `26.8.1` resource indicators remain experimental;
hosted Medplum, deployed public MCP TLS, a real host's approval interface and
reviewer identity remain unverified. Run it with
`npm run mcp:remote:verify -- --confirm-synthetic`.
Next:

- Verify hosted Medplum, deployed public MCP TLS, the approval interface of
  a chosen MCP host and reviewer identity separately.
- Better bounded read coverage for Medplum projects.
- Optional author/verifier Provenance is shipped. Improve reviewer identity
  attribution and audit evidence aligned with HL7's AI Transparency IG.
- The framework-neutral spec now exists as a v0.1 draft:
  [Approval-Gated Agent Writes on FHIR](./docs/agent-write-protocol.md).
  Next: socialize it and recruit an independent implementation.

## Stability

The repo is alpha. The current stable promises are:

- Apache-2.0 license.
- Synthetic-data-first development posture.
- No chart database inside Last EHR.
- Reads go to the configured model provider under the operator's key.
- Writes through the web app remain approval-gated.
- Backend access control belongs to the FHIR backend, not this UI layer.

Everything else, including file structure, tool schemas, and UI flows, can
change until the first 1.0 line is declared.

## Not planned

- Becoming a full EHR or source of truth.
- Bundling a forked FHIR backend.
- Shipping non-BAA-capable model aggregators as first-class providers.
- Claiming HIPAA compliance for the open-source repo.
- Silent autonomous writes to clinically meaningful chart resources.

## How to help

Start with `docs/fhir-coverage.md` (what the agent can reach, and the gaps
listed above), `docs/adapters.md`, `docs/approval-gates.md`, or `docs/mcp.md`, or
pick something from the
[good first issue](https://github.com/cbetz/last-ehr/labels/good%20first%20issue)
label. Small PRs are preferred. If a change touches real clinical risk, open an
issue, start a thread in
[Discussions](https://github.com/cbetz/last-ehr/discussions), or draft a PR
before implementing the whole feature.
