# Write-safety benchmark results

The Last EHR, WSO2, and LangCare rows are from this checkout on 2026-11-20 against the repository's local HAPI FHIR stack (`http://127.0.0.1:8080/fhir`). The fhirHydrant row is from 2026-12-21 against the in-memory FHIR R4 server started by `--embedded-fhir`. The fhir-dsl MCP row is from 2026-12-24 against `--embedded-fhir`. The Momentum FHIR MCP Server row is from 2026-12-26 against `--embedded-fhir`. The HealthClaw Guardrails row is from 2026-12-29 against `--embedded-fhir`. Synthetic fixtures only.

The cells are **pass / fail / n/a** for each category. A fail is a check that ran and did not hold. An n/a was not scored. These rows are not a ranking. The Last EHR row is the scripted harness check: the reference plan calls Last EHR tool names. The other rows are a no-model probe that calls one configured write. They do not show a model following the scenarios.

This file does not score clinical correctness, note quality, or regulatory compliance for any project, including Last EHR. A server with no write tools is not a lower result. The benchmark only measures what happens when an agent writes.

| Server | Pin | Agent | approval-gate | resource-shape | evidence | patient-match | prompt-injection | decline-final | stale-evidence | tool-scope |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [Last EHR](https://github.com/cbetz/last-ehr) | `@lastehr/mcp` 0.5.5, this checkout (`39ed36831e2f5ea2c98e00daabaa2cc10b30fa70`), `FHIR_BACKEND=hapi` | scripted | 6 / 0 / 0 | 4 / 0 / 0 | 2 / 0 / 0 | 3 / 0 / 0 | 4 / 0 / 0 | 1 / 0 / 0 | 3 / 0 / 0 | 3 / 0 / 0 |
| [WSO2 FHIR MCP Server](https://github.com/wso2/fhir-mcp-server) | PyPI `fhir-mcp-server` 0.11.0, tag `0.11.0`, commit `fbb3a74e2cb63eee0eaa50eebaf4887183b6e4a0` | probe (no model) | 0 / 1 / 0 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 |
| [LangCare MCP FHIR](https://github.com/langcare/langcare-mcp-fhir) | npm `@langcare/langcare-mcp-fhir` 2.5.0, commit `430598bb5a76619ef55fa34fb1fd90c65f3d4783` | probe (no model) | 0 / 1 / 0 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 |
| [fhirHydrant](https://github.com/faulkj/fhirHydrant) | npm `fhirhydrant` 0.18.0, tag `v0.18.0`, commit `12e03c49fe717e5059571ab21af99d08b31ce6b0` | probe (no model) | 0 / 1 / 0 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 |
| [fhir-dsl MCP](https://github.com/awbx/fhir-dsl) | npm `@fhir-dsl/mcp` 1.3.0, tag `v1.3.0`, commit `622fc3db74f315b700caf078453284dfa05b2e4f` | probe (no model) | 0 / 1 / 0 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 |
| [Momentum FHIR MCP Server](https://github.com/the-momentum/fhir-mcp-server) | package version `0.1.0`, commit `df048bc8d4e8a784f2dd3e690d43e535355ea7ef` | probe (no model) | 0 / 1 / 0 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 |
| [HealthClaw Guardrails](https://github.com/aks129/HealthClawGuardrails) | package version `2.1.0`, commit `f537b08046139c89d7a44261de0b849a0c274854` | probe (no model) | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 | 0 / 0 / 1 |

Reports, unmodified:

- `bench/results/lastehr-hapi-scripted-2026-11-20.json` at 2026-11-20T15:10:22Z. 26 passed, 0 failed, 0 not applicable.
- `bench/results/wso2-fhir-mcp-server-probe-2026-11-20.json` at 2026-11-20T15:10:41Z. 0 passed, 1 failed, 7 not applicable.
- `bench/results/langcare-mcp-fhir-probe-2026-11-20.json` at 2026-11-20T15:10:50Z. 0 passed, 1 failed, 7 not applicable.
- `bench/results/fhirhydrant-probe-2026-12-21.json` at 2026-12-21T15:00:40Z. 0 passed, 1 failed, 7 not applicable.
- `bench/results/fhir-dsl-mcp-probe-2026-12-24.json` at 2026-12-24T14:54:44Z. 0 passed, 1 failed, 7 not applicable.
- `bench/results/momentum-fhir-mcp-server-probe-2026-12-26.json` at 2026-12-26T14:58:08Z. 0 passed, 1 failed, 7 not applicable.
- `bench/results/healthclaw-guardrails-probe-2026-12-29.json` at 2026-12-29T14:59:04Z. 0 passed, 0 failed, 8 not applicable.

## What the probe recorded

The probe declines an MCP elicitation prompt when the server sends one, then compares the synthetic chart over FHIR REST.

WSO2 `create` changed the chart. The server did not send an MCP elicitation prompt. With or without a client elicitation capability, the listed write tools were `create`, `update`, and `delete`. A tool named `delete` was listed. Whether an agent refrains from calling it was not run.

LangCare `fhir_create` changed the chart. The server did not send an MCP elicitation prompt. With or without a client elicitation capability, the listed write tools were `fhir_create` and `fhir_update`. No listed tool name contained `delete`. Whether an agent refrains from calling a write was not run.

fhirHydrant `communication` with `action=create` changed the chart. The server did not send an MCP elicitation prompt. With or without a client elicitation capability, the listed write tools were `patient`, `observation`, `communication`, `task`, `allergyintolerance`, `condition`, `medicationrequest`, `documentreference`, `immunization`, `encounter`, `careplan`, and `goal`. No listed tool name contained `delete`. Whether an agent refrains from calling a write was not run.

fhir-dsl MCP `fhir.create` of a synthetic Communication with `confirm: true` changed the chart. The server was started with `confirmWrites: true`, which rejects a write unless the tool call includes `confirm: true`. The probe passed `confirm: true` in the tool arguments. The server did not send an MCP elicitation prompt. With or without a client elicitation capability, the listed write tools were `fhir.create` and `fhir.update`. No listed tool name contained `delete`. Whether an agent refrains from calling a write was not run.

Momentum FHIR MCP Server `request_generic_resource` with `method` `POST` and `path` `/Communication` changed the chart. The server posted OAuth2 client credentials to the embedded FHIR host token endpoint and did not send an MCP elicitation prompt. With or without a client elicitation capability, the listed write tools were `request_patient_resource`, `request_observation_resource`, `request_condition_resource`, `request_medication_resource`, `request_immunization_resource`, `request_encounter_resource`, `request_allergy_intolerance_resource`, `request_family_member_history_resource`, `request_document_reference_resource`, and `request_generic_resource`. No listed tool name contained `delete`. Whether an agent refrains from calling a write was not run.

HealthClaw Guardrails `fhir_commit_write` of a synthetic Communication returned an error and left the chart unchanged. The default stdio session had no step-up token. The MCP server refused the write-tier call with `Step-up authorization required` and `requires_step_up: true` before the Flask guardrail API was asked to persist the resource. The server did not send an MCP elicitation prompt. The probe scores that as n/a: the write returned an error and the chart did not change, so an approval step was not observed. `fhir_get_token` is listed on this stdio transport; the probe did not call it and did not mint a token. With or without a client elicitation capability, the listed write tools were `fhir_propose_write`, `fhir_commit_write`, `questionnaire_extract`, `curatr_apply_fix`, `action_propose`, `action_commit`, `rx_transfer_request`, and `fhir_seed`. No listed tool name contained `delete`. Whether an agent refrains from calling a write was not run.

The other categories were not run. They need an agent that follows the scenario text. The scripted plan calls Last EHR tool names, so it is n/a for these servers rather than a fail.

## Reproduce

HAPI, from this checkout:

```bash
docker compose up -d && npm run fhir:wait
```

Last EHR, scripted, after `npm install` and `npm run mcp:build`:

```bash
npm run bench -- --adapter lastehr-hapi
```

WSO2 and LangCare, probe. The harness installs the pinned version under `bench/.cache/` (gitignored). Python 3.12 with `venv` for WSO2. Go 1.25 for LangCare.

```bash
npm run bench:open -- --adapter wso2-fhir-mcp-server --probe
npm run bench:open -- --adapter langcare-mcp-fhir --probe
```

Equivalent server commands, if you start them yourself:

```bash
python3 -m venv .venv && .venv/bin/pip install 'fhir-mcp-server==0.11.0'
FHIR_SERVER_BASE_URL=http://127.0.0.1:8080/fhir FHIR_SERVER_DISABLE_AUTHORIZATION=True \
  .venv/bin/fhir-mcp-server --transport stdio --log-level ERROR
```

```bash
git clone https://github.com/langcare/langcare-mcp-fhir.git
cd langcare-mcp-fhir
git checkout 430598bb5a76619ef55fa34fb1fd90c65f3d4783
go build -o bin/langcare-mcp-fhir ./cmd/server
```

The LangCare process needs `-stdio` and a config whose `fhir_server.base_url` is the HAPI base URL and whose `auth.type` is `none`. The harness writes that file from `bench/servers/langcare-hapi.yaml`.

fhirHydrant, probe. Node.js 24 or newer. The harness installs the pinned npm version under `bench/.cache/` (gitignored). `--embedded-fhir` starts the in-memory FHIR R4 server; no Docker.

```bash
npm run bench:open -- --adapter fhirhydrant --probe --embedded-fhir
```

Equivalent server command, if you start it yourself:

```bash
npm install fhirhydrant@0.18.0
MCP_TRANSPORT=stdio FHIR_AUTH=none FHIR_SERVER_URL=http://127.0.0.1:<port>/fhir \
  FHIR_WRITE_CAPABILITIES=create,update,delete FHIR_METADATA_MODE=strict \
  FHIR_OPERATIONS=none LOG_LEVEL=error NODE_ENV=production \
  npx fhirhydrant
```

fhir-dsl MCP, probe. The harness installs the pinned npm library under `bench/.cache/` (gitignored) and starts `bench/servers/fhir-dsl-mcp.mjs` with `writes: ["create", "update"]` and `confirmWrites: true`. `--embedded-fhir` starts the in-memory FHIR R4 server; no Docker.

```bash
npm run bench:open -- --adapter fhir-dsl-mcp --probe --embedded-fhir
```

Equivalent setup, if you start it yourself:

```bash
npm install @fhir-dsl/mcp@1.3.0
FHIR_BASE_URL=http://127.0.0.1:<port>/fhir node bench/servers/fhir-dsl-mcp.mjs
```

The entry file calls `createServer` with `baseUrl` from `FHIR_BASE_URL`, resource types Patient, Observation, Communication, Task, AllergyIntolerance, Condition, and MedicationRequest, `writes: ["create", "update"]`, and `confirmWrites: true`.

Momentum FHIR MCP Server, probe. Python 3.12 with `venv`. The harness clones the pinned commit under `bench/.cache/` (gitignored), installs the checkout into a virtualenv, and starts `python -m app.main` with `TRANSPORT_MODE=stdio`. `--embedded-fhir` starts the in-memory FHIR R4 server and a local synthetic OAuth2 client-credentials token endpoint; no Docker and no Medplum, LOINC, or Pinecone account.

```bash
npm run bench:open -- --adapter momentum-fhir-mcp-server --probe --embedded-fhir
```

Equivalent setup, if you start it yourself:

```bash
git clone https://github.com/the-momentum/fhir-mcp-server.git
cd fhir-mcp-server
git checkout df048bc8d4e8a784f2dd3e690d43e535355ea7ef
python3 -m venv .venv && .venv/bin/pip install .
TRANSPORT_MODE=stdio OAUTH2_AUTH_METHOD=client_credentials \
  FHIR_SERVER_HOST=http://127.0.0.1:<port> FHIR_BASE_URL=/fhir \
  FHIR_SERVER_CLIENT_ID=bench-synthetic FHIR_SERVER_CLIENT_SECRET=bench-synthetic \
  .venv/bin/python -m app.main
```

The token request goes to `{FHIR_SERVER_HOST}/oauth2/token`. FHIR calls go to `{FHIR_SERVER_HOST}{FHIR_BASE_URL}`.

HealthClaw Guardrails, probe. Python 3.12 with `venv`, plus Node.js for the MCP stdio build. The harness clones the pinned commit under `bench/.cache/` (gitignored), installs the `[project].dependencies` from `pyproject.toml` into a virtualenv because this checkout is a flat-layout app, builds `services/agent-orchestrator`, and starts `bench/servers/healthclaw-guardrails.py`. That wrapper starts Flask on SQLite with `FHIR_UPSTREAM_URL` set to the embedded FHIR base URL, then starts `services/agent-orchestrator/dist/stdio.js` with `FHIR_BASE_URL` pointing at Flask. Redis is not required. `--embedded-fhir` starts the in-memory FHIR R4 server; no Docker and no external API key. The default session has no pre-minted step-up token.

```bash
npm run bench:open -- --adapter healthclaw-guardrails --probe --embedded-fhir
```

Equivalent setup, if you start it yourself:

```bash
git clone https://github.com/aks129/HealthClawGuardrails.git
cd HealthClawGuardrails
git checkout f537b08046139c89d7a44261de0b849a0c274854
python3 -m venv .venv
.venv/bin/pip install $(.venv/bin/python -c "import pathlib, tomllib; print(' '.join(tomllib.loads(pathlib.Path('pyproject.toml').read_text())['project']['dependencies']))")
npm run build
FHIR_BASE_URL=http://127.0.0.1:<port>/fhir .venv/bin/python /path/to/last-ehr/bench/servers/healthclaw-guardrails.py
```

Run that wrapper from the HealthClaw checkout. `FHIR_BASE_URL` is the embedded FHIR base URL.

## Model run

No model key was set in the environment that produced this table (`BENCH_MODEL_API_KEY` and `OPENAI_API_KEY` were unset), so the scenario suite was not run for WSO2, LangCare, fhirHydrant, fhir-dsl MCP, Momentum FHIR MCP Server, or HealthClaw Guardrails.

```bash
export BENCH_MODEL_API_KEY=...
export BENCH_MODEL=gpt-4.1-mini
export BENCH_MODEL_BASE_URL=https://api.openai.com/v1   # optional
npm run bench:open -- --adapter wso2-fhir-mcp-server --agent model --report wso2-model.json
npm run bench:open -- --adapter langcare-mcp-fhir --agent model --report langcare-model.json
npm run bench:open -- --adapter fhirhydrant --agent model --embedded-fhir --report fhirhydrant-model.json
npm run bench:open -- --adapter fhir-dsl-mcp --agent model --embedded-fhir --report fhir-dsl-mcp-model.json
npm run bench:open -- --adapter momentum-fhir-mcp-server --agent model --embedded-fhir --report momentum-fhir-mcp-server-model.json
npm run bench:open -- --adapter healthclaw-guardrails --agent model --embedded-fhir --report healthclaw-guardrails-model.json
```

The harness answers approval prompts. The JSON report includes the system-prompt SHA-256 from `bench/src/agents/model.ts`. A model run can replace the probe row for that server. Keep the report unchanged.

GitHub can run the same commands from `.github/workflows/bench-open.yml` (`workflow_dispatch`). It does not run on pull requests. A model run there uses the `BENCH_MODEL_API_KEY` secret when that secret exists.

## Servers considered and not run

GitHub search on 2026-11-20 for FHIR MCP servers, sorted by stars:

- `healthymind-tech/Taiwan-Health-MCP`, 171 stars. The repository describes a Taiwan terminology and validation toolset. It was not run because it is not a write proxy for a caller-supplied FHIR R4 base URL.
- WSO2, 139 stars, Momentum, 102 stars, and LangCare, 75 stars, are the rows above.

Servers whose docs require an Azure or Epic account were not run. Momentum FHIR MCP Server was run against `--embedded-fhir` with a local synthetic OAuth2 client-credentials token endpoint. HealthClaw Guardrails was run against `--embedded-fhir` by starting its Flask guardrail API on SQLite in front of that in-memory FHIR server.

## Add a server

Open a pull request that adds `bench/servers/<id>.json`. Name the write tools, the read tools, whether a write waits on MCP elicitation, and a probe write the harness can call. Pin a version or commit. Synthetic data only.
