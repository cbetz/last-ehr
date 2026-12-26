# Architecture

The FHIR server stores the chart. Last EHR lets a model request chart data
and propose entries. Each write requires a separate review.

## Runtime shape

| Step | What happens in the web app |
| --- | --- |
| Ask | The browser sends a message to `/api/chat`. In model-backed mode, the configured model can request a tool. |
| Read | FHIR tools query the backend with the configured credentials. Results can reach the model before any write review. |
| Review | A proposed entry appears in the browser. Approval lets the tool attempt the write. The FHIR server still enforces its own permissions. |
| Cancel | The proposed entry stays off the chart. A deployment can separately audit rejected proposals. |

The [architecture diagram in the README](../README.md#how-it-works) shows the
web request path. The [Work pilot](./assistant-work.md) has its own service,
persistent job store and reviewer sign-in.

## Main modules

- `app/api/chat/route.ts`: the streaming chat endpoint.
- `lib/ai/tools.ts`: the web FHIR tools and the system prompt.
- `packages/mcp/src/chart-read.ts`: chart-read implementations and the
  chart-section allowlist shared by the web agent and MCP package.
- `lib/fhir/backend.ts`: the `FhirBackend` interface and backend factory.
- `lib/fhir/medplum.ts`: Medplum adapter.
- `lib/fhir/hapi.ts`: plain FHIR R4 REST adapter for local HAPI mode.
- `components/demo/demo-chat.tsx`: browser chat and approval-card rendering.
- `packages/mcp/src`: standalone MCP package (Medplum, or the local HAPI
  stack via `FHIR_BACKEND=hapi`): read-only by default with an opt-in
  human-approved write profile, and four
  chart-reading tools.
- `scripts/mcp-demo.ts`: checkout-only synthetic HAPI MCP Local Lab. It shares
  the two read schemas, but its separate read facade resolves only the seeded
  fixture identifiers and never accepts credentials or a remote endpoint.
- `lib/eval/fhir-agent-safety.ts`: disposable synthetic workflow evaluator for
  the web agent's search, proposal, approval, denial, chart-association, and
  cleanup mechanics. It is not a clinical or authorization certification.

## Tool surface

Reads:

- `search_patients`
- `show_patient_info`
- `read_chart_section` — one bounded read over an allowlist of patient-scoped
  chart sections, with status, category, code, and date filters. The tool
  builds every query; the model picks a section and filters and never supplies
  raw search parameters. See [FHIR coverage](./fhir-coverage.md) for the
  current sections and the reasons some resource types are deliberately absent.
- `read_document` — reads inline plain-text or Markdown attachments from a
  document already listed in the patient's chart. Pointer-only attachments,
  PDFs, and scans are reported as unread, never as empty.

Writes:

- `add_note`
- `record_observation`
- `record_superseding_observation` — creates a corrected observation linked
  to the earlier entry. The earlier entry remains unchanged on the chart.
- `create_task`

The web app marks write tools with `needsApproval: true`, so the SDK pauses and
the UI renders an approval card before `execute` runs. Recognized vital signs
are coded from a pinned local LOINC/UCUM table
([`packages/mcp/src/vitals.ts`](../packages/mcp/src/vitals.ts)), and the approval card renders
those derived codes from the same function, so the reviewer sees the codes that
will save.

## Data boundary

Last EHR stores no chart database of its own.

- Chart data lives in the FHIR backend.
- Chart context read by the agent is sent to the configured model provider.
- The public demo tags writes by browser session so visitors see seed data plus
  their own writes.
- Backend authentication, tenant isolation, and RBAC belong to the FHIR backend.

## Backend boundary

The `FhirBackend` interface is intentionally small:

- `search`
- `searchResources`
- `createResource`
- `deleteResource` for seeding/admin tooling only

Adapter authors should keep the interface boring. Do not add app-specific
authorization logic to an adapter; rely on the backend's own access controls.
