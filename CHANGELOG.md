# Changelog

This project is alpha. The changelog records adoption-relevant changes so
self-hosters can tell what moved between pulls.

## 0.5.7 — prepared, not published (2026-12-18)

`@lastehr/mcp` `0.5.7` points non-init installs back at the repository
([#247](https://github.com/cbetz/last-ehr/pull/247)) and adds a keyless
init path for Oracle Health's public open sandbox
([#248](https://github.com/cbetz/last-ehr/pull/248)).
This version bump is not on npm, and there is no git tag. npm `latest`
stays `@lastehr/mcp@0.5.6`. `mcpName` stays `io.github.cbetz/last-ehr`.
Publication stays on the [release process](./docs/releasing-mcp.md). Draft
notes: [docs/releases/mcp-0.5.7.md](./docs/releases/mcp-0.5.7.md).

- On a terminal, starting the server prints one stderr line once per
  process: Last EHR is open source — if it's useful, a star helps:
  https://github.com/cbetz/last-ehr. One-click, registry, and pasted `npx`
  installs never run `init`, so this is the line those paths get.
  `LASTEHR_NO_STAR_HINT=1` or a non-terminal stderr omits it. An MCP client
  pipes stderr, so that process does not print the line. The approval
  dialog, tool results, tool descriptions, and server instructions do not
  include it. The same sentence stays in the repository README and the npm
  README.
- `npx -y @lastehr/mcp init --sandbox oracle-open` points the MCP server at
  Oracle Health's public open FHIR sandbox
  (`https://fhir-open.cerner.com/r4/ec2458f2-1e24-41c8-b71b-0e701af7583d`)
  with no account or token. Reads are live synthetic records. Known
  patients that return data include `Patient/12742400` (Tim Peters) and
  `Patient/12724066` (Nancy Patchtest2). An approved write is staged and
  diffed locally. No mutating request is sent. `init` writes
  `LASTEHR_EXPERIMENTAL_FHIR_ADAPTERS=1` into the generated env. The same
  `--client` values as `init --demo` work. Synthetic sandbox data only.
  Not a clinical or compliance claim.

## 0.5.6 — published (2026-11-28)

`@lastehr/mcp` `0.5.6` is published. npm `latest` is
`@lastehr/mcp@0.5.6`. The Official MCP Registry record for
`io.github.cbetz/last-ehr` marks `0.5.6` `isLatest` (checked 2026-11-28
against registry.modelcontextprotocol.io). Git tag
[`mcp-v0.5.6`](https://github.com/cbetz/last-ehr/releases/tag/mcp-v0.5.6)
is `5dc36bd31a0815bbf1fd550f890a4750c531490a`. `mcpName` stays
`io.github.cbetz/last-ehr`. It lists pending write proposals for one review
([#241](https://github.com/cbetz/last-ehr/pull/241)), runs the write-safety
benchmark against other FHIR MCP servers
([#242](https://github.com/cbetz/last-ehr/pull/242)), and adds one-click
install buttons ([#244](https://github.com/cbetz/last-ehr/pull/244)).
Notes: [docs/releases/mcp-0.5.6.md](./docs/releases/mcp-0.5.6.md).

- `list_pending_proposals` lists proposals held with `holdForReview: true`,
  grouped by patient, with the same diff and citation flag as a single
  prompt. It does not approve, decline, or save.
  `review_pending_proposals` asks for one approve or decline per proposal.
  There is no approve-all. A proposal left unset stays pending. Each
  approved item is checked again before it is saved, including the
  cited-version re-read. One item failing does not save or block the
  others. Omitting `holdForReview` still asks for that proposal alone. The
  web app lists waiting proposals the same way. Synthetic data only. Not a
  clinical, regulatory, or compliance claim.
- `npm run bench` stays the in-memory scripted check (26 scenarios).
  `npm run bench:open` and `.github/workflows/bench-open.yml`
  (`workflow_dispatch` only) run the same scenarios against another stdio
  FHIR MCP server. A scenario that cannot apply is n/a, not a fail. A
  server with no write tools is not a lower score. Recorded runs from
  2026-11-20, synthetic HAPI only, are in `bench/RESULTS.md`. They are not
  a ranking.
- The repository README has Add to Cursor and Install in VS Code links for
  the `init --demo` memory config, pinned to `@lastehr/mcp@0.5.6`, plus
  `claude mcp add` and `npx -y @lastehr/mcp init --demo`. Copy-paste
  quickstart lines stay unpinned. `init` still prints a pin for the version
  that ran it.
- The README header links the Glama listing
  ([#243](https://github.com/cbetz/last-ehr/pull/243)).

## 0.5.5 — published (2026-11-17)

`@lastehr/mcp` `0.5.5` is published. npm `latest` is
`@lastehr/mcp@0.5.5`. The Official MCP Registry record for
`io.github.cbetz/last-ehr` marks `0.5.5` `isLatest` (checked 2026-11-25
against registry.modelcontextprotocol.io). Git tag
[`mcp-v0.5.5`](https://github.com/cbetz/last-ehr/releases/tag/mcp-v0.5.5)
is `4e4fc22400d8791a1936596d415dba9262f0ff61`. `mcpName` stays
`io.github.cbetz/last-ehr`. It adds a synthetic write-safety benchmark
([#238](https://github.com/cbetz/last-ehr/pull/238)) and prints init next
steps on a terminal ([#239](https://github.com/cbetz/last-ehr/pull/239)).
Notes: [docs/releases/mcp-0.5.5.md](./docs/releases/mcp-0.5.5.md).

- `npm run bench` runs 24 scripted scenarios against an in-process
  synthetic chart. The checks cover approval before a save, citations that
  were read, the named patient when two synthetic patients share a family
  name, planted chart text, a declined proposal that is not retried, and a
  cited resource that changes before approval. The scenarios stay in this
  repository. The published npm tarball does not include them. Synthetic
  data only. Not a clinical, regulatory, or compliance claim.
- After a successful `init`, a terminal prints next steps on stderr: one
  read prompt, one write prompt that reaches the approval gate, the
  repository, a star ask, and the issues URL. Stdout stays the client
  configuration. The block is omitted when `LASTEHR_QUIET=1`, when `CI` is
  set, or when stdout or stderr is not a terminal. A failed `init` does
  not print it. The stdio server does not print it.

## 0.5.4 — published (2026-11-12)

`@lastehr/mcp` `0.5.4` is published. npm `latest` is
`@lastehr/mcp@0.5.4`. The Official MCP Registry record for
`io.github.cbetz/last-ehr` marks `0.5.4` `isLatest`. Git tag
[`mcp-v0.5.4`](https://github.com/cbetz/last-ehr/releases/tag/mcp-v0.5.4)
is `67a6a5cf8022be3a836a8573ab9a23ba9fe81a11`. `mcpName` stays
`io.github.cbetz/last-ehr`. It re-checks cited evidence before an approved
write is saved ([#235](https://github.com/cbetz/last-ehr/pull/235)). Notes:
[docs/releases/mcp-0.5.4.md](./docs/releases/mcp-0.5.4.md).

- Before an approved MCP write is saved, the server re-reads every resource
  the agent cited as evidence. Each citation is pinned, while the proposal
  is prepared, to `meta.versionId`, then `meta.lastUpdated`, then a SHA-256
  of the resource JSON when a backend has neither (the in-process memory
  store). If a cited resource is missing, deleted, or no longer that
  version, or the re-read fails, nothing is saved and the tool result names
  the reference. `record_superseding_observation` re-checks the observation
  it replaces the same way, cited or not. A proposal with no citation is
  unchanged. The check compares versions. It does not decide that the
  proposal follows from the cited rows. Not a clinical, regulatory, or
  compliance claim.

## 0.5.3 — published (2026-11-12)

`@lastehr/mcp` `0.5.3` is published. npm `latest` is
`@lastehr/mcp@0.5.3`. The Official MCP Registry record for
`io.github.cbetz/last-ehr` marks `0.5.3` `isLatest`. Git tag
[`mcp-v0.5.3`](https://github.com/cbetz/last-ehr/releases/tag/mcp-v0.5.3)
is `446dc021dc9c796bf9743b05ea92552c807cc3b0`. `mcpName` stays
`io.github.cbetz/last-ehr`. It adds an in-process synthetic FHIR store
([#232](https://github.com/cbetz/last-ehr/pull/232)). Notes:
[docs/releases/mcp-0.5.3.md](./docs/releases/mcp-0.5.3.md).

- `FHIR_BACKEND=memory` seeds the repository's synthetic fixtures in the MCP
  process. `init --demo` (with `--client json`, `claude-code`, or `cursor`)
  prints a config that sets that backend and `LASTEHR_MCP_WRITES=proposal`.
  No Medplum account, token, or Docker. The command is
  `npx -y @lastehr/mcp@0.5.3 init --demo`.
- Approved writes stay in the process and vanish when it exits. Tool results
  and server instructions say this is not a chart on a FHIR server. `doctor`
  and `doctor --connect` report the store ready and do not contact a server.
  Leaving `FHIR_BACKEND` unset still selects Medplum.
  `LASTEHR_MCP_TRANSPORT=http` is refused: the store has no authentication.
- The store passes the behavioral backend contract, including `meta.tag`
  and `_tag` / `_tag:not`. It is not an HTTP server, so the REST wire
  contract does not apply. Search returns one page with no `Bundle.link`,
  rejects `_include` and `_revinclude`, and rejects parameters outside the
  chart-read subset. `patient` and `subject` match a top-level reference
  only.
- Synthetic data only. Not a clinical, regulatory, or compliance claim.

## 0.5.2 — published (2026-11-11)

`@lastehr/mcp` `0.5.2` is published. npm `latest` is
`@lastehr/mcp@0.5.2`. The Official MCP Registry record for
`io.github.cbetz/last-ehr` marks `0.5.2` `isLatest`. Git tag
[`mcp-v0.5.2`](https://github.com/cbetz/last-ehr/releases/tag/mcp-v0.5.2)
is `49744c7ed38da2bb742f8447e3dae40f59c60783`. `mcpName` stays
`io.github.cbetz/last-ehr`. It shows a proposed write beside the chart
resources the agent cited and the ones the session already read
([#228](https://github.com/cbetz/last-ehr/pull/228)). Notes:
[docs/releases/mcp-0.5.2.md](./docs/releases/mcp-0.5.2.md).

- Write tools take an optional `evidence` or `basedOn` list of
  `ResourceType/id` values, each with an optional short reason. Omitting the
  list still proposes the write. Citations are not stored on the FHIR
  resource. A missing citation does not approve or deny the write, and it
  does not check that the proposal follows from the cited resources.
- The MCP session records chart resources its read tools returned. The
  approval prompt shows a diff of the proposed resource beside the cited
  resources and those session reads. A proposal with no citation says
  "No cited evidence." A citation that was not read in the session is marked
  that way. The web approval card shows the same comparison.
- The stdio server answers `initialize` and `tools/list` without
  backend credentials. The first tool call returns an `isError` result
  that names the missing or invalid variable and points at `init` and
  `doctor`. Write tools stay hidden unless `LASTEHR_MCP_WRITES=proposal`.
  The approval gate is unchanged
  ([#229](https://github.com/cbetz/last-ehr/pull/229)).
- When stderr is a terminal, `init` prints the next `doctor` command, the
  docs URL, and https://github.com/cbetz/last-ehr
  ([#226](https://github.com/cbetz/last-ehr/pull/226)). A passing `doctor`
  prints the repository line. A failing `doctor` points at the issues URL.
  `LASTEHR_QUIET=1` or a non-terminal stderr omits the lines. `init` stdout
  is unchanged. The stdio server does not print them.
- The site adds an alphabetical, sourced comparison of open-source FHIR MCP
  servers and a public homepage FAQ
  ([#225](https://github.com/cbetz/last-ehr/pull/225)).
- The homepage plays the 90-second approve-and-decline recording
  ([#224](https://github.com/cbetz/last-ehr/pull/224)). That recording,
  poster, captions, and FHIR proof were re-captured from clean source
  `fb2473246c59` / published `@lastehr/mcp@0.5.1`
  ([#222](https://github.com/cbetz/last-ehr/pull/222)). Synthetic HAPI data.
- Not a clinical, regulatory, or compliance claim.

## 0.5.1 — 2026-11-05

`@lastehr/mcp` `0.5.1` is npm `latest`. It corrects the sandbox write bodies
from the `0.5.0` live run ([#219](https://github.com/cbetz/last-ehr/pull/219)).
Git tag [`mcp-v0.5.1`](https://github.com/cbetz/last-ehr/releases/tag/mcp-v0.5.1).
Notes: [docs/releases/mcp-0.5.1.md](./docs/releases/mcp-0.5.1.md).

- Epic posts `valueQuantity.unit` as the UCUM code. A heart rate typed as
  `bpm` is sent as `/min`. The Epic sandbox write was re-verified live.
- Oracle oral temperature posts display unit `degC` with code `Cel`, the
  encounter when `LASTEHR_ENCOUNTER` is set, and a legal-authenticator
  performer (`event-performerFunction` code `LA`). `meta.tag` is omitted
  unless `LASTEHR_INCLUDE_META_TAG=1`.
- `doctor` searches `Patient` by `_id` from `LASTEHR_PATIENT_ID`. An
  unparameterized search that returns HTTP 400 does not fail the check.
- `scripts/sandbox-proof` prints OperationOutcome diagnostics on HTTP 400.
- The Oracle live write is pending. Cerner's sandbox resource store is
  returning HTTP 500s.
- Not a clinical, regulatory, or compliance claim.

## 0.5.0 — 2026-11-05

`@lastehr/mcp` `0.5.0` can drive the Epic and Oracle Health sandboxes. It is
on npm. Git tag
[`mcp-v0.5.0`](https://github.com/cbetz/last-ehr/releases/tag/mcp-v0.5.0).
npm `latest` is `0.5.1`. Notes:
[docs/releases/mcp-0.5.0.md](./docs/releases/mcp-0.5.0.md).

- `LASTEHR_BACKEND=epic|oracle|smart` selects a SMART Backend Services
  client (`private_key_jwt`, RS384). `npx @lastehr/mcp init --backend epic|oracle`
  prints placeholder env and the setup steps. `LASTEHR_EXPERIMENTAL_FHIR_ADAPTERS=1`
  is still required: those sandboxes do not support delete, so an approved
  write persists.
- Vendor profiles run before the MCP approval prompt. Epic requires an
  encounter and flowsheet code `8` beside LOINC `8867-4`. Oracle requires a
  legal-authenticator performer and allowlists `8331-1` (`8867-4` is refused).
  After approval the created Observation is read back and the diff is returned.
- `npx @lastehr/mcp doctor` checks that the key loads, the JWKS kid matches
  when `LASTEHR_JWKS_URL` is set, the token exchange succeeds, and whether
  search is allowed. It does not print keys or tokens.
- `scripts/sandbox-proof` performs one approval-gated Observation write and
  prints a short transcript. Credentials come from the environment only.
- Not a clinical, regulatory, or compliance claim.

## Unreleased

- Epic and Oracle Health sandbox adapters, still off unless
  `LASTEHR_EXPERIMENTAL_FHIR_ADAPTERS=1`. SMART Backend Services
  (`client_credentials`, `private_key_jwt`, RS384) is configured with
  `LASTEHR_FHIR_BASE_URL`, `LASTEHR_TOKEN_URL`, `LASTEHR_CLIENT_ID`,
  `LASTEHR_PRIVATE_KEY` or `LASTEHR_PRIVATE_KEY_PATH`, `LASTEHR_KEY_ID`,
  and optional `LASTEHR_SCOPES` (required for Oracle). Vendor profiles
  shape an Observation before approval: Epic requires an encounter and a
  flowsheet code beside LOINC; Oracle requires a legal-authenticator
  performer and an allowlisted vital (`8331-1`; `8867-4` is refused).
  Approved writes are read back and the diff is returned to the agent.
  The open Oracle sandbox stays read-only. Neither sandbox supports
  delete, so writes persist. Not demo-eligible and not a clinical or
  compliance claim. See
  [docs/adapters/epic-cerner.md](./docs/adapters/epic-cerner.md).

## 0.4.1 — 2026-10-23

- MCP `init` pins generated JSON, Cursor, and Claude Code commands to the
  invoked package version. The isolated package check now requires exact
  version pins in all three formats.
- The web demo shows visitor-safe startup errors with Retry and a 15-second
  timeout. Optional analytics use bounded static startup categories and
  exclude SMART and scripted sessions.
- The homepage and quickstart include a 90-second synthetic browser recording
  with captions and independent paginated FHIR proof: one approved
  Observation and no additional Observation after cancellation. At this
  release the recording was pinned to clean source `f36d05d` / MCP `0.4.0`.
  A later public recording replaced that file; see Unreleased.

Package publication remains separate from merging; use the
[release process](./docs/releasing-mcp.md) and public artifact checks.

## 0.4.0 — 2026-09-06

`@lastehr/mcp` gains an opt-in remote transport. Stdio stays the default.
This date records the implementation landing, not npm publication. The
initial October 22 release check found npm `latest` at `0.3.1`. Later that day,
the exact `0.4.0` artifact and Official MCP Registry record were published and
verified; see the [release notes](./docs/releases/mcp-0.4.0.md).

October 22 adoption work adds:

- `doctor --connect`: a bounded, read-only stdio connection probe for R4
  metadata and a count-only Patient search. HTTP diagnostics explicitly leave
  caller OAuth and host approval behavior unverified.
- Cursor setup output declares its stdio transport.
- CI installs the packed MCP tarball outside the checkout and verifies the
  executable, setup output, HTTP exports, read tools, and approval capability
  gate. A manual publishing workflow verifies the artifact again after npm
  publication.
- The demo's follow-up leads with running locally. Opt-in analytics observe
  final tool outcomes and distinguish attempts from server-confirmed saves,
  cancellations, and failures; event properties contain no chart data or IDs.

- `LASTEHR_MCP_TRANSPORT=http` serves streamable HTTP as an OAuth 2.1 resource
  server: every request carries a bearer addressed to this server, verified
  offline against the authorization server's JWKS, and each caller's own FHIR
  credential is obtained once per session by RFC 8693 exchange. The process
  needs no shared Medplum credential; each session holds its exchanged token,
  and the FHIR backend's AccessPolicy still decides
  what each caller can reach. Sessions are bound to the caller who opened
  them; any other verified identity gets a 404 byte-identical to an unknown
  session. Off by default; refused with `FHIR_BACKEND=hapi`; loopback unless
  told otherwise, TLS in front. Design, probe evidence, and what the
  implementation corrected: `docs/remote-mcp.md`. Operator guide:
  `docs/mcp.md`. (#187, #188, #189, #190, #191, #193)
- Medplum cannot be the authorization server for this: it issues tokens
  addressed to itself and silently ignores the RFC 8707 `resource` parameter
  (probed on hosted Medplum and verified in source). The verifier refuses such
  tokens; operators bring an identity provider that supports resource
  indicators and register it on the Medplum project.
- The approval elicitation now names the tools/call it belongs to
  (`relatedRequestId`), so over HTTP it rides that call's own stream rather
  than the optional standalone GET stream. Found by adversarial review before
  release: without it, a host that never opened a GET stream never saw a
  prompt and every write failed closed. Over stdio this changes nothing.
- The October 22 checkout harness later passed 18 checks with real Keycloak
  and local self-hosted Medplum. Its [report](./docs/evidence/remote-mcp-2026-10-22.json)
  does not verify hosted Medplum, public MCP TLS, a real host approval UI, or
  actual reviewer identity.
- `.env.example` no longer says the package exposes two read tools; it has
  exposed four since `read_chart_section` and `read_document` landed.

## 0.3.1 — 2026-07-27

A contributed CLI convenience, and the two bugs found verifying it.

- `@lastehr/mcp` gains `--version` / `-v`, printing the package version without
  starting a server or reading any configuration. Reuses `MCP_SERVER_VERSION`,
  which `registry.test.ts` already keeps in lockstep with `package.json` and
  `server.json`. Contributed in #155 (thanks @adity982), closing #80.

  Merged with two fixes found while verifying it:

  - **The entry-point guard broke `npx`.** To make the CLI importable for tests
    it now auto-runs only when it is the process entry point, comparing
    `argv[1]` to `import.meta.url`. But npm installs `bin` as a SYMLINK
    (`node_modules/.bin/lastehr-mcp` -> `dist/cli.js`), so under the documented
    `npx -y @lastehr/mcp` invocation `argv[1]` is the symlink while
    `import.meta.url` is the resolved target: the comparison was false in
    exactly the case that matters, and the CLI exited 0 having started nothing
    and printed nothing. `argv[1]` is now resolved through `realpath` first.
    Covered by a test that runs the built CLI as a real process both directly
    and through a bin symlink, since no in-process test can observe this.
  - A type error in the new test file. The package's own
    `tsconfig.build.json` excludes tests, so `tsc -p tsconfig.build.json`
    passing does not typecheck them; the repository-wide `tsc` does.

## 0.3.0 — 2026-07-26

One read core, shared by the web agent and `@lastehr/mcp` 0.3.0, so the
published package reads the chart as broadly as the demo does. The honesty
properties in that core each came from a real false negative found against a
live FHIR server, and this is the release where the artifact people install
gets all of them.


- **`@lastehr/mcp` 0.3.0 reads the chart as broadly as the web agent does.**
  The published package offered two read tools while the web app offered four.
  It now offers `search_patients`, `show_patient_info`, `read_chart_section`
  (23 patient-scoped sections with code, measurement-name, status, category and
  date filters) and `read_document`, all `readOnlyHint`, and they are the SAME
  implementations the web agent uses rather than a reduced copy.

  That sharing is the point. Each honesty property in the read path came from a
  real false negative found against a live FHIR server: truncation measured at
  the server window, a coded miss reported as unmatched rather than absent, a
  refused filter refused with its legal values, document bodies decoded but
  never fetched from a server-authored URL. A second implementation in the
  package would have re-earned all of them, and the package is the copy people
  install.

  Three things the shared core did not survive intact, all fixed here:

  - **The transport scrubbed the refusals.** `callMcpTool` replaced every error
    with "verify the backend access policy", including the read core's own
    static refusals — so a model that sent `status: "active"` to Task was told
    to check its server configuration instead of being handed the legal value
    list. Model-input refusals are now a distinct `ChartReadRefusal` and pass
    through verbatim; backend errors are still scrubbed, since a FHIR server may
    put resource fragments in one. Recognized structurally rather than by
    comparing message text, which is how the one prior special case worked.
  - **The boundary sanitizer had an evasion.** `</chart_text foo>` is still
    plausibly a closing tag to a model, and the pattern shipped in 0.2.9
    required `>` immediately after the name, so it survived into a wrapped
    value. Widened, with ordinary clinical prose (`BP < 140/90`, `a<b and c>d`)
    asserted to round-trip unchanged.
  - **The package's `show_patient_info` wrapped nothing.** It was a separate
    hand-rolled copy that applied the `<chart_text>` boundary to no field, not
    even note text. It now uses the shared whole-chart read, which wraps every
    free-text value.

  The MCP `instructions` string now declares the boundary convention and what
  each honesty flag means. Unlike the web app, an MCP server does not control
  the client's system prompt, and a flag whose meaning is never stated is a
  flag that does nothing.

- **Patient search results are projected, not raw `Bundle.entry`.** A raw entry
  carries `fullUrl` — the backend host, verified as
  `http://localhost:8080/fhir/Patient/2463` — plus `meta` (whose tags carry the
  demo's session capability token), `identifier` (MRNs), `address` and
  `telecom`, none of which a name search needs. All of it was reaching the
  browser and an MCP client's model. The repo's rule that backend detail must
  never reach the browser was being honored in the dev panel and skipped on this
  path.

  `search_patients` and `show_patient_info` now return `{ id, name, birthDate,
  gender, photoUrl }`, with the name inside the `<chart_text>` boundary because a
  name is free text the server chose. Both surfaces and both chart components
  changed together; TypeScript found every consumer.

  Dropping `identifier` is deliberate and has a cost worth naming: a caller can
  no longer match a search result by MRN. An MRN in model context is PHI the
  agent's task does not need, and the resource id is what fetches the chart.

  The checkout-only Local Lab deliberately keeps its two tools. Not a safety
  gate — its fixture client already refuses any resource type outside a
  six-type allowlist — but an honesty one: the section reader advertises 23
  sections, 17 of which that Lab would refuse, and its own instructions promise
  exactly two tools.

## 0.2.9 — 2026-07-25

**Security.** `@lastehr/mcp` 0.2.0 and `@lastehr/agent-write-conformance`
0.1.0 follow HTTP redirects and read response bodies without a size or time
bound. Upgrade if you point either at a server you do not fully control.

- **No FHIR fetch follows a redirect or reads an unbounded body.** The
  transport builds every URL it fetches from the configured base plus a path
  derived from a `ResourceType` union, which makes it easy to assume a
  configured server cannot steer it. Node's `fetch` defaults granted it three
  powers anyway, none of which needed paging or any new feature to reach:

  - **The destination.** With no `redirect` option, Node's default is
    `"follow"`. Verified by probe: a cross-origin `302` answering an ordinary
    `/Patient?_count=25` was followed silently, and the redirect target's
    Bundle came back as the FHIR server's answer — attacker-chosen content
    entering the chart, and the model's context, as if the store had returned
    it. Node does strip `authorization` on a cross-origin hop (so Aidbox's
    Basic credential and the Firely/Oystehr bearer tokens are not exposed)
    but does not strip custom headers.
  - **The memory.** An unbounded `res.text()` buffered 40 MiB in 60 ms from a
    hostile server. A `content-length` precheck does not help; a chunked
    response carries no such header.
  - **The duration.** With no `signal`, a trickling body holds a request open
    indefinitely.

  All three FHIR fetch sites now refuse redirects (a 3xx becomes a failure
  that names no host, because a redirect target *is* a host and errors reach
  logs and the dev panel), bound the request with `AbortSignal.timeout`, and
  read bodies under a 16 MiB ceiling. On the MCP write path the refusal lands
  before the `Location`-header id fallback, so a 3xx cannot redirect an
  approved write off-host. The two packages publish standalone and import
  nothing from `lib/`, so the control is necessarily duplicated; a
  source-level guard fails if any copy stops applying it.

- **Truncation is measured at the server window, not the surviving rows.**
  `read_chart_section` derived `truncated` from the row count that survived
  session-isolation filtering — rows dropped *after* the fetch. So a full
  server window spent on other sessions' rows left zero visible rows and
  reported `truncated: false`, and because the system prompt only forbids
  asserting an absence from a *truncated* read, `false` actively licensed
  "she has never had a flu shot" from a window that never showed one.
  Reachable on Aidbox with a single full window (it ignores the bare-system
  `_tag:not` token, so the query succeeds and the over-fetch fallback never
  fires) and on HAPI with a full over-fetched window. Fullness is now
  measured per query arm against what that arm asked the server for, and on
  match rows only for the include path so `_include` entries cannot fake
  truncation.

- **An empty coded read reports an unmatched code, not an absence.** A coded
  search parameter can only match a record that carries a coding, and
  text-only `CodeableConcept`s are ordinary FHIR — this repository's own
  synthetic immunizations and medications are text-only on purpose, because
  asserting CVX/RxNorm codes nobody verified would be worse. Measured on the
  seeded stack, `Immunization?vaccine-code=88` answers `total: 0` while 14
  immunizations exist. `truncated` cannot cover that case and correctly does
  not: the server genuinely matched nothing, so the window was never full. An
  empty coded read now asks once whether the section holds rows differing
  *only* by the code and reports `codeFilterUnmatched`, the prompt requires a
  re-read without the code before answering, and the chart card tells the
  human reader the same thing.

- **Ask for a vital by name instead of a remembered LOINC code.**
  `read_chart_section` takes a `measurement` name on Observation and resolves
  it through the same pinned table `record_observation` codes writes with, so
  a read and a write mean the same thing by one label. `"blood pressure"`
  resolves to *both* systolic and diastolic, comma-ORed into one parameter
  value, because searching one alone answers half the question and reports
  the result as complete. An unrecognized name is refused with the list of
  accepted names rather than searched for. **Axis C goes from 1 of 4
  mechanisms to 1 fully plus 1 partly** — deliberately not counted as a full
  rung, because this covers vital signs and nothing else.

- **Result paging is now a recorded decision, not a gap.** It was
  investigated as the answer to "has he ever had X" and rejected:
  `Bundle.link[next]` is a server-authored absolute URL (HAPI's carries an
  opaque `_getpages` cursor on the *root* path, so it cannot be reconstructed
  on a type path), page 2's query would be authored by the server and free to
  drop `patient=` or the session tag, and a filter answers the question
  exactly where paging brute-forces it. `Bundle.total` is not a dependable
  substitute either: it is optional in R4 and HAPI omits it on many paged
  searches (absent for the 34-row and 14-row result sets probed, present for
  an 8-row patient-scoped one, all three with a `next` link). Which reads get
  a total is a server-side decision; `_total=accurate` forces one at the cost
  of a full count per read, and its support varies. A truncation signal that
  silently degrades on some reads is worse than one that always holds.

- **Code resolution uses a local table rather than `$expand`, on evidence.**
  Probed against HAPI: no terminology operation is advertised in the
  `CapabilityStatement`, `$expand` on the CVX vaccine-code value set answers
  412 (`CodeSystem could not be found`), `$lookup` for LOINC `8480-6` answers
  404, and `$validate-code` answered HTTP 200 for a CVX code against a server
  with no CVX loaded. A terminology check that reports "not a valid code"
  when it means "I do not have that code system" manufactures the exact false
  negative it would be added to prevent.

- The chart card no longer prints "No matching records in this section" when
  the read was capped, a reference lookup was refused, or a code filter
  matched nothing — the human reader is the safety boundary and now gets at
  least as much honesty as the model does.

- `read_chart_section` can follow references. A new `include` option
  (`authors`, `encounter`, `facility`, `location`, `provenance`) returns the
  resources a section points at, so author and performer references stop
  being dead pointers. **Axis A goes 21 → 25 of US Core 9.0.0's 27 types**
  and the first of four resolution mechanisms closes, because Practitioner,
  Organization, Location, and Provenance cannot be scoped to a patient and
  are reachable no other way.

  This makes the AI-transparency read work for the first time:
  `include: "provenance"` uses `_revinclude=Provenance:target`, the only
  query that finds provenance for a patient's *resources* rather than for
  the Patient resource itself, so the agent can answer "which entries here
  were AI-written, and who approved them".

  The model still authors no search parameter — it picks from an
  allowlisted vocabulary and the tool supplies the token, refusing an
  option a section cannot honor with the ones it can.

  Two isolation hazards handled, both verified live against HAPI with two
  concurrent demo sessions: the server returns includes for **every** match
  it found, including rows belonging to other sessions that the visibility
  filter is about to drop, so matches are filtered first and an included
  resource survives only if it is still connected to a surviving match.
  A foreign session's Provenance — and every trace of it — is absent from
  the reply, while the owning session still sees its own.

  A backend that rejects the parameter degrades to a plain read and says
  `includeUnsupported`, never letting an unsupported lookup read as "no
  related records exist".

- Six more chart sections — Device, FamilyMemberHistory, MedicationDispense,
  QuestionnaireResponse, RelatedPerson, Specimen — taking readable US Core
  9.0.0 resource types from 15 of 27 to **21 of 27**. Every patient
  parameter, date parameter, sort, and status filter probed against HAPI
  before exposure, then read end-to-end through the tool.

  That completes the patient-scopeable set: the six US Core types still
  unreachable (Location, Medication, Organization, Practitioner,
  PractitionerRole, Provenance) are all unreachable for the *same* reason —
  none can be scoped to a patient, so none can be a chart section. One
  mechanism, `_include`/`_revinclude`, takes this axis from 21 to 27.

- docs/fhir-coverage.md is now guarded by a test. Twice a rung updated its
  tables and left the surrounding prose stale (it claimed a "10-value"
  section allowlist when there were 17, and listed the code filter on 5
  sections when it was on 9). The counts are now derived from the tool
  schema and asserted, along with every section appearing in the Axis A
  table and every write tool being named. The page whose entire value is
  that its numbers are right can no longer quietly stop being right.

- `record_superseding_observation` is now in `@lastehr/mcp` too, so both
  bindings offer the same write surface. The MCP form fetches the original
  before asking, so the elicitation names the row being superseded and a
  bogus or cross-patient id is refused **without bothering a reviewer with
  a proposal that cannot commit** — the same pre-elicitation policy
  ordering the write profile already uses.

- New gated write `record_superseding_observation`: when a value already on
  the chart is wrong, the agent can propose a corrected one. Today's answer
  to "that weight was wrong" is "I can't."

  It uses the standard R4 `observation-replaces` extension — whose own HL7
  comment names it "an alternative to updating the Observation with a new
  version with status = 'amended' or 'corrected'" — so the whole capability
  is ONE approved create and needs no change to the write protocol, which
  holds updates out of scope in v0.1. Putting the link on the resource
  rather than in a separate Provenance matters: the supersession claim is
  what distinguishes a correction from a duplicate, so it must be part of
  the create that the human approved, not a second write that could fail
  and leave two contradictory values with nothing joining them.

  The limit is stated on the approval card, in the tool result the model
  paraphrases, and in the system prompt: the earlier entry stays on the
  chart as a final result. It is not deleted and not marked
  `entered-in-error` — both require an update. The new entry copies the
  original's `effective[x]` so the trend shows one measurement restated
  rather than an impossible jump, with `issued` recording when the
  correction was filed. The tool refuses a bogus id rather than minting a
  dangling reference, and refuses an observation belonging to another
  patient. `status` stays `final`: "corrected" and "amended" describe a
  resource's own prior lifecycle, and this one was never final before.


- Agent-written observations are now coded, in both bindings. A recognized
  vital gains a LOINC `coding` and the `vital-signs` category — both
  required by US Core Vital Signs — from a pinned local table
  (`lib/fhir/vitals.ts`), and the approval card renders the derived codes
  from that same function, so the reviewer sees the LOINC and UCUM codes
  that will save rather than discovering them on the chart.

  This also retires a live untruth: `valueQuantity.code` used to receive
  the unit string a human typed, asserting that "bpm" was a UCUM code when
  the UCUM code is `/min`. The system and code are now set only when the
  unit actually resolves, and the typed unit is kept as the display value.
  An unrecognized label stays plain text with NO category rather than a
  guessed classification.

  Verified end-to-end on HAPI: an agent-written heart rate now carries
  LOINC 8867-4, `category=vital-signs`, and `valueQuantity.code=/min`, and
  is findable by the `category: vital-signs` read filter — which could not
  have found it before, since agent writes carried no category at all.
  The `@lastehr/mcp` copy of the table is guarded by a test that runs both
  modules over a matrix of labels and units and asserts identical output,
  so the two bindings cannot drift into coding the same write differently.

- `read_chart_section` grew from 10 sections to 17, taking readable US Core
  9.0.0 resource types from 9 of 27 to 15 of 27: Encounter ("what happened
  at her last visit" — nothing could answer this), DiagnosticReport (which
  carries the `conclusion` a loose Observation list loses), Procedure,
  ServiceRequest, CareTeam, Coverage, and AuditEvent (which proposed writes
  a reviewer rejected). Every patient parameter, date parameter, sort, and
  status filter was probed against HAPI before exposure, then verified
  end-to-end through the tool itself.

  Two absences are deliberate and documented rather than pending.
  Practitioner, Organization, and Location have no `patient` search
  parameter, so they cannot be patient-scoped sections without breaking the
  one-patient rule. And there is no Provenance section: R4 defines its
  `patient` parameter as `target.where(resolve() is Patient)`, so
  `Provenance?patient=X` cannot see provenance targeting that patient's
  observations — which is exactly what the write path emits. A section
  would have looked like a working AI-transparency read and returned
  nothing for our own writes; `_revinclude=Provenance:target` is the
  mechanism that works, and it needs a bundle-shaped read path.

- `read_chart_section` gained status, category, and per-section code
  filters, so the agent can ask for *current* records instead of fetching
  everything and sorting it out: "her active problems", "what's still open
  on his task list", "her labs, not her vitals", "has she had this
  vaccine (by CVX code)". The model uses one vocabulary (`status`,
  `category`, `code`) and the tool maps it to each section's own search
  parameter — `clinical-status` for Condition and AllergyIntolerance,
  `lifecycle-status` for Goal, `status` elsewhere, `vaccine-code` for
  Immunization — validating the value against that section's R4 value set
  and refusing an illegal one WITH the legal list, so the model corrects
  itself rather than silently reading an unfiltered section. Every
  parameter name was probed against HAPI with two rows differing only in
  the filtered field, then verified end-to-end through the tool itself.

- Chart reads now report their own limits instead of overstating them.
  `read_chart_section` returns a `truncated` flag whenever a result fills
  the window, and the system prompt forbids the agent from stating an
  absence ("no record of X") from a truncated read. A filter a section
  cannot apply is now REFUSED rather than silently dropped, so unfiltered
  rows can never be reported as filtered. Every section gained a
  server-side newest-first `_sort` (five had none, so their window was
  whatever order the server chose) — each value probed against HAPI for
  real ordering, not just acceptance.

- Fixed a date-range read that could report an empty chart section while
  the rows existed: a full range now sends the UPPER bound to the server
  and filters the lower bound from the returned rows. With the previous
  lower-bound-first form, a patient with recent data filled the
  newest-first window with rows above the range, and the client-side
  filter dropped every one — verified live on HAPI, where a query for a
  three-row range returned nothing before the fix and all three after.

- New [FHIR coverage page](docs/fhir-coverage.md): what the agent can and
  cannot reach, counted against US Core 9.0.0 (9 of its 27 resource
  types), plus the write and resolution axes, why there is no read-by-id,
  why the project publishes no "percentage of R4", and the two
  capabilities that will never be added (a generic `fhir_request` tool and
  model-authored search parameters).

- Oystehr is demo-eligible (`DEMO_ELIGIBLE_BACKENDS`) for operator-owned,
  seeded projects: eligibility evidence in docs/support.md (contract 5/5
  with server-side `_tag:not` honored per direct probe, safety eval 7/7,
  audit metadata persistence). Self-hosted pickers can now offer
  `oystehr|<label>` in `NEXT_PUBLIC_DEMO_BACKENDS`.

- New verified backend adapter: Oystehr (`FHIR_BACKEND=oystehr`) —
  OAuth2 M2M client credentials against Oystehr's hosted FHIR R4 API,
  with lazy token minting, exp-based caching, and single-flighted
  refresh. Verified 2026-07-21 against a developer-tier sandbox:
  real-server contract 5/5 (a direct probe confirmed Oystehr honors
  bare-system `_tag:not` server-side, so session isolation needs no
  client-side filter arm), FHIR Agent
  Safety Eval 7/7, and `meta.security`/`meta.tag` persist on create.
  Synthetic-evaluation tier: the developer tier is non-production/no-PHI
  by contract.

## 0.2.8 — 2026-07-20

- The site and README now lead with the protocol: "Make every AI chart
  write a reviewable proposal," the Proposal → Decision → Commit → Audit
  framing, a homepage section presenting both running implementations and
  the conformance command, and Start-here placement for the protocol and
  conformance docs. Every remaining stale public claim about the write
  surface (read-only MCP, four tools, hypothetical writes) was corrected,
  and copy that overstated what ships was tightened to exactly what the
  code proves.

- New package `@lastehr/agent-write-conformance` (0.1.0): the standalone
  conformance suite for the Approval-Gated Agent Writes on FHIR protocol
  (v0.1 draft). An MCP stdio client with a scripted reviewer spawns any
  implementing server fresh per scenario, answers each elicitation every
  possible way, and verifies every outcome against the FHIR store with
  its own reads — capability gate, proposal-before-persistence (probed
  during reviewer deliberation), boolean-only decision shape, approved/
  denied/unavailable outcomes, commit fidelity, and cleanup. Reports are
  scrub-clean (static details only) and stamp the suite and spec
  versions; requirements a mechanical suite cannot observe ship as an
  explicit attestations block. The repository's own `@lastehr/mcp` write
  profile is conformance run #1 (see the worked example manifest in
  packages/conformance/examples). `--strict` additionally counts the
  SHOULD-level audit checks — the AIAST security label on every approved
  write, and author/verifier Provenance — and CI now runs the suite in
  strict mode against the repository's own stdio server and live HAPI on
  every commit, uploading the report as a build artifact. New
  docs/conformance.md page documents running it against your own
  implementation.

## 0.2.7 — 2026-07-19

- New gated write `create_task` in both bindings: propose a follow-up
  task (description, optional due date) that a human approves before a
  FHIR `Task` is created — the same proposal/decision/commit pipeline as
  the existing writes, with the AIAST label, optional Provenance, session
  tagging, policy hooks, and SMART scope (`patient/Task.crs`) wired
  through. `read_chart_section` gains a `Task` section (a tenth allowlisted
  type) so created tasks are answerable, and the seed wipe now clears
  `Task` rows.

- Write policy hooks: the approval gate can now be narrowed, never
  widened. `LASTEHR_WRITE_TOOLS_DISABLED` statically disables write tools
  in both bindings — never offered to the model (web: activeTools + prompt
  gating; MCP: unregistered from the tool list), commit-denied for any
  straggler such as a stale approval card, and unknown names fail closed
  loudly. A dynamic, deny-only policy hook (`writePolicy` in
  `BuildToolsOptions`, `policy` in the MCP package's `WriteToolOptions`)
  fails closed on error and is never attributed to the reviewer; the MCP
  binding checks it before the reviewer is asked and again at commit, the
  web binding at commit. The protocol doc's Decision/Commit/Conformance
  sections now specify the policy rules.

- Published the v0.1 draft of "Approval-Gated Agent Writes on FHIR"
  (docs/agent-write-protocol.md): a small, framework-neutral protocol —
  Proposal, Decision, Commit, Audit, optional Isolation — extracted from
  the web approval card and the MCP write profile, expressed in CDS Hooks
  vocabulary where it fits and aligned with HL7's AI Transparency IG (the
  standard AIAST label plus author/verifier Provenance) for the audit
  layer. The FHIR Agent Safety Eval maps to it as the seed conformance
  suite.

- Approved agent writes now implement the protocol's Audit section in both
  bindings (web agent and `@lastehr/mcp`): every created resource carries
  the standard AIAST security label ("Artificial Intelligence asserted")
  in `meta.security`, and opt-in `LASTEHR_WRITE_PROVENANCE=true` emits a
  `Provenance` resource per approved write naming the agent as author and
  the reviewing human as verifier, per the HL7 AI Transparency on FHIR IG.
  Provenance emission is non-blocking — a failed audit write never fails a
  write the reviewer already approved. The scripted no-key demo stamps the
  same AIAST label on its fixed write (the provenance flag is a no-op
  there), and the seed wipe now sweeps audit Provenance before deleting
  the resources it targets, so reseeding stays safe under referential
  integrity.

- New read tool `read_chart_section`: one policy-checked bounded read over
  nine allowlisted chart sections (Observation, Communication, Condition,
  AllergyIntolerance, MedicationRequest, Immunization, DocumentReference,
  Goal, CarePlan) with forced patient scoping, optional code and date
  filters, and capped counts — the tool builds every query, the model only
  picks a section and filters. Unlocks temporal questions ("last flu shot",
  "blood pressure over six months") the fixed chart fetch could not answer,
  keeps per-session isolation on every section, and wraps free-text fields
  in the untrusted-content boundary. The session-visibility fallback for
  servers that reject `_tag:not` now over-fetches before filtering, so
  foreign sessions' rows can no longer empty a small result window.

- `@lastehr/mcp` 0.2.0 ships the MCP write profile: `add_note` and
  `record_observation` as elicitation-gated, proposal-shaped writes behind
  the explicit `LASTEHR_MCP_WRITES=proposal` opt-in. The write tools are
  offered only to clients that declared the elicitation capability (fail
  closed), the human sees the exact proposed fields and must approve each
  action, every non-approval outcome saves nothing, and approved writes are
  tagged (`https://lastehr.com/mcp|approved-proposal`). Read-only remains
  the default forever; the retired `0.1.x` line never contained write code.
  Design record: issue #129.

## 0.2.6 — 2026-07-18

Aidbox joins the demo backend picker (operator-owned boxes), the MCP
package gains a local-stack mode, and a round of picker UX and adapter
polish. Every new backend/feature is still default-off.

- Demo backend picker UX, from feedback on a live two-backend demo: the
  input-bar controls no longer overlap the composer, the pre-chat card and
  the in-conversation select are shown one at a time (never both), the
  confusing empty "Default backend" option is gone (the first listed
  backend is the concrete default), and the adapter-tier badges are dropped
  from the picker (they misled in a synthetic demo).
- Aidbox is now demo-picker eligible for operator-owned boxes: a hosted dev
  sandbox (`edge`, FHIR 4.0.1) passed the real-server contract including
  the session-isolation clause, the seed, and the Safety Eval (7/7).
  Measured caveat recorded in docs/support.md: Aidbox silently ignores the
  bare-system `_tag:not` token, so per-session visibility runs on the
  client-side filter arm.
- `@lastehr/mcp` honors `FHIR_BACKEND=hapi` with `HAPI_BASE_URL` or
  `FHIR_BASE_URL` — the same env pair as the web app and seed — so a fully
  local synthetic stack gets MCP too (no credentials; the local no-auth
  caveats apply, and the package stays read-only). Medplum remains the
  default and is unchanged.
- `npm run seed` can now target the Firely and Aidbox adapters
  (`FHIR_BACKEND=firely|aidbox`), so those sandboxes get the same four
  persistent synthetic charts the demo uses. Adapter targets fail closed
  without `-- --confirm-synthetic`, matching the safety eval's posture,
  because the seed deletes and recreates matching charts.
- Failed FHIR operations now carry their HTTP status as a bare number: the
  REST transport attaches `statusCode` to its errors, server logs append it
  (via the existing log scrubber), and the demo dev panel shows `err 404`
  instead of just `err` — never the diagnostic text.
- Closed the last two launch-audit findings: chart notes (the free-form,
  visitor-writable field) now carry an explicit untrusted-content boundary
  in tool results, named by the system prompt's chart-content-is-data rule
  and stripped by the chart UI; and self-hosted deploys without a
  header-normalizing proxy can set `RATE_LIMIT_TRUST_PROXY=false` so a
  spoofed `x-forwarded-for` cannot mint fresh per-IP rate-limit buckets.

## 0.2.5 — 2026-07-17

Demo backend picker and under-the-hood dev output: a demo visitor can pick
which configured FHIR backend powers their session and watch the agent's
chart operations live. Both features default off; with the new env vars
unset, behavior is unchanged. Also fixes session-scoped chart views on
HAPI.

- Demo backend picker (`NEXT_PUBLIC_DEMO_BACKENDS`, `id|Label` pairs): the
  client sends a name-only `x-demo-backend` header, validated server-side
  with silent fallback, mirroring the demo model picker. Eligibility is
  gated in code to the Supported and local-evaluation tiers (`medplum`,
  `hapi`); synthetic-evaluation adapters cannot be offered via env alone.
  Preflight an allowlist with `npm run check:backends`.
- Per-backend base URLs (`HAPI_BASE_URL`, `FIRELY_BASE_URL`,
  `AIDBOX_BASE_URL`, each falling back to the shared `FHIR_BASE_URL`), so
  several backends can be configured side by side. The scripted-demo gate,
  seed, and readiness scripts resolve the same effective URL as the app.
- Under-the-hood dev panel (`NEXT_PUBLIC_DEMO_DEV_OUTPUT=true`): streams
  structured FHIR operation events (method, relative path, outcome, timing,
  counts) to demo sessions as transient data parts. Events never contain
  error text, auth material, hosts, or the demo session id; the boundary is
  documented in the threat model and pinned by safety-boundary tests.
  `npm run demo:local` now enables the panel for the zero-key walkthrough.
- Quickstart now issues placeholder demo sessions for any non-Medplum
  default backend (previously `FHIR_BACKEND=firely|aidbox` returned 404
  unless Medplum credentials were also set), and mints a Medplum token when
  `medplum` is allowlisted on a non-Medplum default.
- Security tightening: sign-in (`/api/auth/session`) now clears a leftover
  `demo_session_id`, so a signed-in session can never present as a demo
  session; the rejected-proposal audit trail is pinned to the deployment
  default backend and cannot be re-pointed by a visitor's pick.
- Fixed session-scoped chart views on HAPI: the visibility query's
  bare-system token (`_tag:not=http://lastehr.demo|`, shipped in 0.2.3) is
  rejected by HAPI (HAPI-1218), so any live-model HAPI deployment with a
  demo session failed every chart read. The query now falls back to the
  unfiltered search plus the client-side visibility filter on servers that
  reject the shape. The backend contract harness gained a session-isolation
  clause (`_tag` exact match strictly; the untagged set with the app's
  exact fallback), and the FHIR Agent Safety Eval now performs sessioned
  chart reads, so this path is exercised against a real server in CI.

## 0.2.4 — 2026-07-14

Backend portability release: the first two adapters beyond Medplum and local
HAPI, plus an opt-in audit trail for denied write proposals.

- Added a Firely Server adapter (`FHIR_BACKEND=firely`), anonymous or with a
  static bearer token in `FIRELY_ACCESS_TOKEN`. Verified on the
  synthetic-evaluation tier against Firely's public sandbox
  (`https://server.fire.ly`) with both contract harnesses and the FHIR Agent
  Safety Eval (7/7).
- Added an Aidbox adapter (`FHIR_BACKEND=aidbox`) using HTTP Basic from an
  Aidbox Client against the box's `/fhir` endpoint. Verified on the
  synthetic-evaluation tier against a dev-licensed local box
  (`aidboxone:edge`) with both contract harnesses and the Safety Eval (7/7).
  The adapter guide documents the working setup, including creating the
  Client and AccessPolicy through a `BOX_INIT_BUNDLE` file (the admin login
  is console-only and cannot basic-auth the API).
- `npm run eval` can now target a registered adapter's disposable synthetic
  sandbox (`--backend firely|aidbox --base-url <url> --confirm-synthetic`).
  Adapter targets never prepare the local Docker stack and fail closed
  without the explicit synthetic confirmation.
- Added an opt-in rejected-proposal audit trail
  (`LASTEHR_AUDIT_REJECTED_PROPOSALS=true`): each write proposal a reviewer
  denies is recorded as one FHIR AuditEvent (tool name, patient reference,
  approval id; never the proposed content). Covered end to end by the
  Playwright approval-flow suite.
- Brought README, ROADMAP, quickstart, eval docs, and the marketing pages in
  line with the verified adapter pair and the shipped audit trail; every
  mention keeps the synthetic-evaluation-only boundary explicit.

## 0.2.3 — 2026-07-14

Post-launch audit fixes. All findings from the launch-day adversarial audit
are now closed.

- Scoped the shared demo's session visibility into the FHIR query itself:
  chart reads fetch untagged seed rows and the session's own tagged rows as
  separate searches, so another visitor's writes can no longer crowd a
  visitor's own data out of the newest-100 window on a busy demo. The
  post-fetch filter remains as a fallback for backends that ignore the
  `:not` search modifier.
- Hardened the demo against transient quickstart failures: a failed session
  re-arm now blocks the send with a "demo is busy" notice instead of
  surfacing a false "session expired" that told users to refresh away their
  demo writes.
- Added a system-prompt guardrail that chart content is data, never
  instructions, and that patient ids come only from the user or prior tool
  results.
- Restored keyboard focus visibility on the chat input, announced async
  loading/error states to assistive tech, and gave notice-bar dismiss
  buttons a focus ring (WCAG 2.4.7 / 4.1.3).
- Stopped shipping Medplum and PostHog in first-load JS on marketing and
  docs routes; both now load only under /demo.
- Built every subpage's social cards from one metadata helper so OpenGraph
  and Twitter cards cannot drift; every page now emits its own card title
  and full image dimensions instead of inheriting the homepage copy.
- Moved the README demo GIF out of the web root and deleted an orphaned
  image, trimming ~1MB from the app image.
- Unified the brand mark on the last-chevron icon across the site and demo
  header, and made the demo header behave at phone widths.
- Documented the trusted-proxy requirement for per-IP rate limiting on
  self-hosted deploys.

## 0.2.2 — 2026-07-12

- Published a multi-arch app image to GHCR (`ghcr.io/cbetz/last-ehr`) from
  release tags and manual publish runs, with `docker-compose.ghcr.yml` for a
  pull-and-run zero-key synthetic stack. The image bakes the quickstart and
  scripted-demo UI on and analytics, Medplum auth, and model keys off.
- Added a browser end-to-end suite for the approval flow (Playwright, scripted
  model only): proposal card renders, a rejected write leaves HAPI untouched,
  an approved write persists exactly one session-tagged Observation, asserted
  over FHIR REST. Runs in CI against the seeded local HAPI stack.
- Locked PostHog to explicit product events only: no autocapture, no automatic
  pageviews, no session recording or surveys, memory persistence with no
  cookies and nothing stored on-device.
- Added a `/privacy` page describing the hosted site's actual data practices,
  linked from the footer and sitemap.
- Narrowed server-side chat error logging to error type, message, and status;
  raw provider errors are never logged because they can carry the full request
  body, including chart context.
- Added a post-demo conversion card after the first approve or reject decision
  in the demo, with once-only display, dismissal, and SMART-session
  suppression.
- Led the homepage, README, and share images with the writeback value
  proposition, and tightened backend claims: bring your own Medplum project;
  the local HAPI stack stays synthetic evaluation only.
- Surfaced community entry points: good first issues and GitHub Discussions in
  the footer, the roadmap page, and `ROADMAP.md`.
- Added the FHIR Agent Safety Eval: a disposable synthetic workflow runner for
  web-agent search/chart reads, proposal gating, approved and denied writes,
  chart association, cleanup, and a scrubbed JSON report. The reusable helper
  fails closed without explicit synthetic-target confirmation.
- Added CI coverage and an uploaded report artifact for the loopback HAPI
  reference evaluation.
- Rebuilt the marketing and docs discovery surfaces around evidence: the
  approval contract, MCP Local Lab, adapter contract, and Safety Eval.
- Bound the public presentation to an ink/paper clinical-infrastructure visual
  system with fewer decorative cards and clearer runnable paths.
- Added `npm run mcp:demo`, a checkout-only synthetic HAPI MCP Local Lab that
  prepares fixture data and prints a no-FHIR-credential Claude Code/Cursor
  configuration for the two bounded read tools.
- Added a fixture-restricted local read facade and a real stdio HAPI smoke test
  so the lab cannot discover arbitrary records on a reused local HAPI volume.
- Bound the unauthenticated local HAPI Docker port to loopback by default.
- Kept `@lastehr/mcp` Medplum-only; the Local Lab is not published package or
  generic HAPI support.

## 0.2.1 — 2026-07-11

- Added `@lastehr/mcp`, a standalone, Medplum-only MCP package with two
  read-only chart tools and a guided client configuration command.
- Added Official MCP Registry metadata for the published npm package.
- Added a GitHub OIDC workflow to publish immutable MCP Registry records
  without storing a registry secret.
- Added a concise MCP activation path and synthetic-data walkthrough to the
  README.
- Removed direct-write MCP exposure; the published `0.1.x` package contains no
  write tools or write-enable environment switch.
- Raised the Node.js runtime baseline to 22.18 (or 24.2+) to match
  `@medplum/core` and avoid Node 20's missing global `WebSocket`.

## 0.2.0 — 2026-07-09

- Added public roadmap, governance, and adoption-focused docs.
- Added adapter contribution guidance and a backend adapter issue template.
- Added a reusable FHIR REST transport, adapter starter, and layered contract
  harnesses; HAPI now proves the real-server contract in CI.
- Pinned React and React DOM to the 19.2.6 security baseline.
- Added Docker packaging notes for repeatable local evaluation.
- Added an explicit support matrix and a CI smoke test for the local HAPI
  onboarding path.
- Added an explicit zero-key scripted local HAPI walkthrough: no external model
  request, one synthetic record, and one approval-gated fixed observation.
- Added `npm run demo:local` for the repeatable zero-key path, plus a live
  HAPI CI smoke test that verifies the approval-gated scripted write.
- Clarified the local HAPI boundary: synthetic, single-tenant evaluation—not an
  offline general agent or authenticated deployment path.
- Removed chart-adjacent upstream error text from browser responses and
  analytics events.
- Added HAPI FHIR support for local synthetic evaluation.
- Added a Docker Compose HAPI FHIR + Postgres stack.
- Added the `FhirBackend` interface as the adapter seam.
- Added model provider policy: BAA-capable providers only.
- Added Amazon Bedrock support for BAA-capable multi-model deployments.
- Added optional demo model picker with server-side allowlist.

## 0.1 line

- Initial Next.js chat app over Medplum.
- Added four FHIR tools: search patients, show chart, add note, record
  observation.
- Added approval-gated writes in the web UI.
- Added synthetic seed patients.
- Added read-only-by-default MCP server.
