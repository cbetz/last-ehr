# Last EHR MCP 0.5.7: a repository pointer and a keyless Oracle sandbox

Pending publication. Merging the version bump does not publish the package,
cut a tag, or open a GitHub release. npm `latest` stays
`@lastehr/mcp@0.5.6` until the [release process](../releasing-mcp.md) runs
on purpose. `mcpName` stays `io.github.cbetz/last-ehr`.

The changes since `0.5.6` are
[PR #247](https://github.com/cbetz/last-ehr/pull/247), merged as
`a3548388124c9c1813b58fcf8e78dfc3aec1cf6f`, and
[PR #248](https://github.com/cbetz/last-ehr/pull/248), merged as
`0dbe7811e606c10cdde85571bbc0925d6995a2ab`.

## A pointer back to the repository

One-click install, a registry install, and a pasted `npx -y @lastehr/mcp`
never run `init`, so they never print the init next-steps block.

When stderr is a terminal, starting the server prints one line once per
process:

```text
Last EHR is open source — if it's useful, a star helps: https://github.com/cbetz/last-ehr
```

`LASTEHR_NO_STAR_HINT=1` skips it. A non-terminal stderr skips it. An MCP
client pipes stderr, so that process does not print the line. A skipped
write does not consume the once-per-process flag.

The approval dialog does not include the sentence. Tool results, tool
descriptions, and server instructions do not include it. Nothing in this
path makes a network call.

The same sentence stays in the repository README and in
`packages/mcp/README.md`, which is the README npm publishes.

## Keyless Oracle Health open sandbox

```bash
npx -y @lastehr/mcp init --sandbox oracle-open
npx -y @lastehr/mcp init --sandbox oracle-open --client cursor
npx -y @lastehr/mcp init --sandbox oracle-open --client claude-code
```

`init --sandbox oracle-open` configures the server for Oracle Health's
public open FHIR sandbox at
`https://fhir-open.cerner.com/r4/ec2458f2-1e24-41c8-b71b-0e701af7583d`.
No account, token, or `Authorization` header. `init` writes
`LASTEHR_BACKEND=oracle-open`, `LASTEHR_MCP_WRITES=proposal`, and
`LASTEHR_EXPERIMENTAL_FHIR_ADAPTERS=1` into the generated env. The same
`--client` values as `init --demo` work. `--sandbox` accepts only
`oracle-open`, and it cannot be combined with `--demo` or `--backend`.

Reads are live synthetic records. Known patients that return data:
`Patient/12742400` (Tim Peters) and `Patient/12724066` (Nancy Patchtest2).
Checked 2026-12-16. Do not treat other ids as known.

An approved write is staged and diffed locally against what would be sent.
The staged id is a dry-run id. No mutating request is posted. `doctor` GETs
metadata and does not send a write. If the host is down, rate limited, or
returns an error, the tool result is one sentence and not a stack trace.

`init --demo` is unchanged: an in-process store, no account, and approved
writes that vanish when the process exits. The credentialed Epic and Oracle
Health sandboxes (`init --backend epic` and `init --backend oracle`) still
need a client id and a private key. An approved write on those sandboxes
persists, because they do not support delete.

Synthetic sandbox data only. Not a clinical, regulatory, or compliance
claim.

## Install pin

The repository README Add to Cursor and Install in VS Code links install
the config `init --demo --client cursor` prints: `FHIR_BACKEND=memory`,
`LASTEHR_MCP_WRITES=proposal`, and `npx -y` pinned to
`@lastehr/mcp@0.5.7`. No account, token, or Docker.

The same screen prints:

```bash
claude mcp add lastehr --env FHIR_BACKEND=memory --env LASTEHR_MCP_WRITES=proposal -- npx -y @lastehr/mcp
npx -y @lastehr/mcp init --demo
npx -y @lastehr/mcp init --sandbox oracle-open
```

Those copy-paste lines stay unpinned. `init` still prints a pin for the
version that ran it. `lib/docs/readme-install.test.ts` decodes the buttons
and checks they match `init --demo`.

After publication the install pin is `@lastehr/mcp@0.5.7`. npm `latest`
stays `@lastehr/mcp@0.5.6` until then.
