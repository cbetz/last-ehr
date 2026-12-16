#!/usr/bin/env node

import { config as loadEnv } from "dotenv";
import { realpathSync } from "node:fs";
import { pathToFileURL } from "node:url";

import { writeDoctorNextStep, writeInitNextSteps } from "./cli-hints.js";
import { McpConfigurationError, loadMcpConfig } from "./config.js";
import { runDoctor } from "./doctor.js";
import { isMcpClient, renderInit, sandboxGuide, type InitBackend, type McpClient } from "./init.js";
import { isSandboxBackend } from "./sandbox-config.js";
import { MCP_SERVER_VERSION, startMcpServer } from "./server.js";

function hasExplicitMedplumAuth(env: NodeJS.ProcessEnv) {
  return Boolean(
    env.MEDPLUM_ACCESS_TOKEN ||
      env.MEDPLUM_CLIENT_ID ||
      env.MEDPLUM_CLIENT_SECRET,
  );
}

function loadEnvironmentFiles(env: NodeJS.ProcessEnv) {
  // MCP stdio hosts must receive no non-protocol stdout. dotenv's quiet mode
  // also keeps an installed package silent when a project has local env files.
  // An MCP host's explicit credential must win as a complete auth choice: do
  // not supplement an access token with client credentials from a checkout's
  // .env file, which would make the safe configuration look ambiguous.
  if (hasExplicitMedplumAuth(env)) {
    return;
  }

  loadEnv({ path: ".env.local", quiet: true });
  loadEnv({ path: ".env", quiet: true });
}

function help() {
  return [
    "Last EHR MCP — read-only FHIR chart tools (Medplum, the local HAPI stack, or an in-process synthetic store)",
    "",
    "Usage:",
    "  npx -y @lastehr/mcp                 Start the stdio MCP server",
    "  npx -y @lastehr/mcp init [--client json|claude-code|cursor] [--backend epic|oracle|smart] [--sandbox oracle-open] [--demo]",
    "  npx -y @lastehr/mcp doctor          Validate local configuration",
    "  npx -y @lastehr/mcp doctor --connect  Probe stdio FHIR metadata and count-only Patient search",
    "  npx -y @lastehr/mcp bench           Run the write-safety benchmark when this checkout includes bench/",
    "  npx -y @lastehr/mcp --version       Print the package version",
    "",
    "Auth: set MEDPLUM_ACCESS_TOKEN, or MEDPLUM_CLIENT_ID plus MEDPLUM_CLIENT_SECRET.",
    "tools/list succeeds without them. The first tool call names a missing or invalid variable. doctor still rejects a missing credential.",
    "Remote: LASTEHR_MCP_TRANSPORT=http with LASTEHR_MCP_RESOURCE, _OAUTH_ISSUER,",
    "_OAUTH_JWKS_URI, _EXCHANGE_CLIENT_ID, _TOKEN_ENDPOINT (see docs/remote-mcp.md).",
    "Sandboxes: LASTEHR_BACKEND=epic|oracle|smart and LASTEHR_EXPERIMENTAL_FHIR_ADAPTERS=1.",
    "Public sandbox, no keys: init --sandbox oracle-open. Reads Oracle Health's open sandbox. Approved writes are staged and not posted.",
    "Local stack: FHIR_BACKEND=hapi with HAPI_BASE_URL or FHIR_BASE_URL",
    "(no credentials; the local no-auth evaluation stack, synthetic data only).",
    "In-process demo: FHIR_BACKEND=memory, or init --demo. No account, token, or Docker.",
    "Synthetic fixtures only. Approved writes last until the process exits.",
  ].join("\n");
}

function initArgs(args: string[]): { client: McpClient; backend: InitBackend } {
  let client: McpClient = "json";
  let backend: InitBackend = "medplum";
  let demo = false;
  let sandbox: "oracle-open" | undefined;
  let backendExplicit = false;
  for (let index = 0; index < args.length; index += 1) {
    const flag = args[index];
    const value = args[index + 1];
    if (flag === "--demo") {
      demo = true;
      continue;
    }
    if (flag === "--sandbox") {
      if (value !== "oracle-open") {
        throw new McpConfigurationError("init --sandbox accepts oracle-open.");
      }
      sandbox = value;
      index += 1;
      continue;
    }
    if (flag === "--client" && value && isMcpClient(value)) {
      client = value;
      index += 1;
      continue;
    }
    if (flag === "--backend" && value && (value === "medplum" || isSandboxBackend(value))) {
      backend = value;
      backendExplicit = true;
      index += 1;
      continue;
    }
    throw new McpConfigurationError(
      "init accepts --client json|claude-code|cursor, --backend medplum|epic|oracle|smart, --sandbox oracle-open, and --demo.",
    );
  }
  if (sandbox && demo) {
    throw new McpConfigurationError(
      "init --sandbox cannot be combined with --demo. --demo selects the in-process synthetic store.",
    );
  }
  if (sandbox && backendExplicit) {
    throw new McpConfigurationError("init --sandbox cannot be combined with --backend.");
  }
  if (demo && backend !== "medplum") {
    throw new McpConfigurationError(
      "init --demo cannot be combined with --backend. --demo selects the in-process synthetic store.",
    );
  }
  if (sandbox) backend = "oracle-open";
  if (demo) backend = "memory";
  return { client, backend };
}

export async function runCli(
  args: string[] = process.argv.slice(2),
  env: NodeJS.ProcessEnv = process.env,
) {
  const command = args[0] ?? "serve";

  if (command === "--help" || command === "-h" || command === "help") {
    process.stdout.write(`${help()}\n`);
    return;
  }

  if (command === "--version" || command === "-v") {
    process.stdout.write(`${MCP_SERVER_VERSION}\n`);
    return;
  }

  if (command === "bench") {
    const { runBenchCommand } = await import("./bench-command.js");
    await runBenchCommand(args.slice(1));
    return;
  }

  if (command === "init") {
    const parsed = initArgs(args.slice(1));
    process.stdout.write(renderInit(parsed.client, parsed.backend));
    if (
      parsed.backend !== "medplum" &&
      parsed.backend !== "memory" &&
      parsed.backend !== "oracle-open"
    ) {
      process.stderr.write(`${sandboxGuide(parsed.backend)}\n`);
    }
    writeInitNextSteps(
      env,
      process.stderr,
      process.stdout,
      parsed.backend === "oracle-open" ? "oracle-open" : "default",
    );
    return;
  }

  loadEnvironmentFiles(env);

  if (command === "doctor") {
    const doctorArgs = args.slice(1);
    if (doctorArgs.length > 1 || (doctorArgs.length === 1 && doctorArgs[0] !== "--connect")) {
      throw new McpConfigurationError("doctor accepts only --connect (optional, read-only stdio FHIR checks).");
    }
    let config;
    try {
      config = loadMcpConfig(env);
    } catch {
      // Configuration errors may interpolate an invalid env value. Doctor
      // output must stay safe even when that value contains a credential.
      throw new McpConfigurationError(
        "Last EHR MCP configuration is invalid. Check backend, credentials, transport, and write-policy settings; configuration values were withheld.",
      );
    }
    const report = await runDoctor(config, { connect: doctorArgs[0] === "--connect" });
    for (const line of report.lines) console.error(line);
    writeDoctorNextStep(report.ok, env);
    if (!report.ok) process.exitCode = 1;
    return;
  }

  if (command === "serve") {
    // Missing stdio credentials do not stop initialize or tools/list. doctor
    // above still uses the strict loader and reports that configuration.
    const config = loadMcpConfig(env, { allowMissingStdioCredentials: true });
    if (config.transport === "http") {
      // Loaded only here, so a stdio process never pulls in node:http or the
      // SDK's Node transport. loadMcpConfig is pure, so the second load inside
      // startMcpServer on the stdio branch is the same allow-missing load.
      const { startRemoteMcpServer } = await import("./remote-server.js");
      await startRemoteMcpServer({ config });
      return;
    }
    await startMcpServer({ env });
    return;
  }

  throw new McpConfigurationError(`Unknown command: ${command}`);
}

/**
 * True only when this file is the process entry point, so importing it for a
 * test does not start a server.
 *
 * argv[1] must be resolved through realpath first. npm installs the `bin` as a
 * SYMLINK (node_modules/.bin/lastehr-mcp -> dist/cli.js), so under the
 * documented `npx -y @lastehr/mcp` invocation argv[1] is the symlink while
 * import.meta.url is the resolved target. Comparing them unresolved makes this
 * false in exactly the case that matters, and the CLI then exits 0 having done
 * nothing — no server, no error, no output.
 */
function isEntryPoint(): boolean {
  const entry = process.argv[1];
  if (entry === undefined) return false;
  try {
    return import.meta.url === pathToFileURL(realpathSync(entry)).href;
  } catch {
    // argv[1] may not exist on disk (some runners pass a virtual path); fall
    // back to the unresolved comparison rather than refusing to start.
    return import.meta.url === pathToFileURL(entry).href;
  }
}

const isDirectExecution = isEntryPoint();

if (isDirectExecution) {
  runCli().catch((error: unknown) => {
    const message =
      error instanceof McpConfigurationError
        ? error.message
        : "Last EHR MCP could not start. Verify the backend configuration and try again.";
    console.error(message);
    process.exitCode = 1;
  });
}
