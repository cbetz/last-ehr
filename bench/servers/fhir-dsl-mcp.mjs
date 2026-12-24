/**
 * Stdio entry for @fhir-dsl/mcp. The published package is a library with
 * no CLI bin. The harness copies this file through configFiles and starts
 * it with node from the prepared npm cache (cwd), so the import resolves.
 *
 * Writes stay opt-in. confirmWrites requires confirm: true on the tool
 * call itself; that argument is supplied by the caller, not by a separate
 * approval prompt.
 */

import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const baseUrl = process.env.FHIR_BASE_URL;
if (!baseUrl) {
  process.stderr.write("FHIR_BASE_URL is required\n");
  process.exit(1);
}

const mcp = await import(
  pathToFileURL(resolve(process.cwd(), "node_modules/@fhir-dsl/mcp/dist/index.js")).href
);

const server = mcp.createServer({
  name: "fhir-dsl-mcp",
  version: "1.3.0",
  baseUrl,
  resourceTypes: [
    "Patient",
    "Observation",
    "Communication",
    "Task",
    "AllergyIntolerance",
    "Condition",
    "MedicationRequest",
  ],
  writes: ["create", "update"],
  confirmWrites: true,
});

await server.listen(mcp.stdioTransport());
