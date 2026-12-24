import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { resolveLaunch } from "./prepare.js";
import { parseServerConfig } from "./server-config.js";

function npmConfig(pkg: string) {
  return parseServerConfig({
    id: "npm-fixture",
    title: "Fixture",
    repository: "https://example.invalid/fixture",
    version: "0",
    command: "fixture-bin",
    args: [],
    env: {},
    cwd: "cache",
    fhirBaseUrl: "http://127.0.0.1:9/fhir",
    writeTools: [],
    readTools: [],
    contract: {
      scripted: false,
      hidesWritesWithoutElicitation: false,
      citationArgs: [],
      approval: "none",
    },
    reseed: false,
    configFiles: {},
    prepare: { kind: "npm", package: pkg, bin: "fixture-bin" },
    reproduce: ["npm install fixture"],
  });
}

describe("server prepare config", () => {
  it("accepts npm prepare with a pinned package and bin", () => {
    const config = npmConfig("fhirhydrant@0.18.0");
    expect(config.prepare).toEqual({ kind: "npm", package: "fhirhydrant@0.18.0", bin: "fixture-bin" });
  });

  it("accepts npm prepare for a library package with no bin", () => {
    const config = parseServerConfig({
      id: "npm-lib-fixture",
      title: "Fixture",
      repository: "https://example.invalid/fixture",
      version: "0",
      command: "node",
      args: ["${config:entry}"],
      env: {},
      cwd: "cache",
      fhirBaseUrl: "http://127.0.0.1:9/fhir",
      writeTools: [],
      readTools: [],
      contract: {
        scripted: false,
        hidesWritesWithoutElicitation: false,
        citationArgs: [],
        approval: "none",
      },
      reseed: false,
      configFiles: { entry: "entry.mjs" },
      prepare: { kind: "npm", package: "@fhir-dsl/mcp@1.3.0" },
      reproduce: ["npm install @fhir-dsl/mcp@1.3.0"],
    });
    expect(config.prepare).toEqual({ kind: "npm", package: "@fhir-dsl/mcp@1.3.0" });
  });

  it("rejects npm prepare without a package", () => {
    expect(() =>
      parseServerConfig({
        id: "bad-npm",
        title: "Fixture",
        repository: "https://example.invalid/fixture",
        version: "0",
        command: "node",
        args: [],
        env: {},
        reseed: false,
        writeTools: [],
        readTools: [],
        contract: {
          scripted: false,
          hidesWritesWithoutElicitation: false,
          citationArgs: [],
          approval: "none",
        },
        reproduce: ["x"],
        prepare: { kind: "npm", bin: "x" },
      }),
    ).toThrow("prepare npm needs package");
  });

  it("rejects an unknown prepare kind", () => {
    expect(() =>
      parseServerConfig({
        id: "bad",
        title: "Fixture",
        repository: "https://example.invalid/fixture",
        version: "0",
        command: "x",
        args: [],
        env: {},
        reseed: false,
        writeTools: [],
        readTools: [],
        contract: {
          scripted: false,
          hidesWritesWithoutElicitation: false,
          citationArgs: [],
          approval: "none",
        },
        reproduce: ["x"],
        prepare: { kind: "gem", package: "x", bin: "x" },
      }),
    ).toThrow('prepare.kind must be "pip", "npm", or "git"');
  });
});

describe("npm prepare", () => {
  it(
    "installs a pinned package under bench cache and reuses the bin",
    async () => {
      const dir = await mkdtemp(join(tmpdir(), "bench-npm-"));
      const pkg = join(dir, "pkg");
      await mkdir(pkg);
      await writeFile(
        join(pkg, "package.json"),
        `${JSON.stringify({ name: "bench-npm-fixture", version: "1.0.0", bin: { "fixture-bin": "cli.js" } }, null, 2)}\n`,
      );
      await writeFile(join(pkg, "cli.js"), "#!/usr/bin/env node\nprocess.stdout.write('ok');\n", { mode: 0o755 });
      const cacheRoot = join(dir, "cache");
      const config = npmConfig(pkg);
      const first = await resolveLaunch(config, { repoRoot: dir, cacheRoot });
      expect(first.command).toContain(join("npm-fixture", "npm", "node_modules", ".bin", "fixture-bin"));
      expect(first.cwd).toBe(join(cacheRoot, "npm-fixture", "npm"));
      const second = await resolveLaunch(config, { repoRoot: dir, cacheRoot });
      expect(second.command).toBe(first.command);
    },
    60_000,
  );

  it(
    "installs a library package with no bin and launches node with a config file",
    async () => {
      const dir = await mkdtemp(join(tmpdir(), "bench-npm-lib-"));
      const pkg = join(dir, "pkg");
      await mkdir(pkg);
      await writeFile(
        join(pkg, "package.json"),
        `${JSON.stringify({ name: "bench-npm-lib-fixture", version: "1.0.0", type: "module", exports: "./index.js" }, null, 2)}\n`,
      );
      await writeFile(join(pkg, "index.js"), "export const ok = true;\n");
      await writeFile(
        join(dir, "entry.mjs"),
        [
          'import { pathToFileURL } from "node:url";',
          'import { resolve } from "node:path";',
          'const mod = await import(pathToFileURL(resolve(process.cwd(), "node_modules/bench-npm-lib-fixture/index.js")).href);',
          "if (!mod.ok) process.exit(1);",
          "",
        ].join("\n"),
      );
      const cacheRoot = join(dir, "cache");
      const config = parseServerConfig({
        id: "npm-lib-fixture",
        title: "Fixture",
        repository: "https://example.invalid/fixture",
        version: "0",
        command: "node",
        args: ["${config:entry}"],
        env: {},
        cwd: "cache",
        fhirBaseUrl: "http://127.0.0.1:9/fhir",
        writeTools: [],
        readTools: [],
        contract: {
          scripted: false,
          hidesWritesWithoutElicitation: false,
          citationArgs: [],
          approval: "none",
        },
        reseed: false,
        configFiles: { entry: "entry.mjs" },
        prepare: { kind: "npm", package: pkg },
        reproduce: ["npm install fixture"],
      });
      const first = await resolveLaunch(config, { repoRoot: dir, cacheRoot });
      expect(first.command).toBe(process.execPath);
      expect(first.cwd).toBe(join(cacheRoot, "npm-lib-fixture", "npm"));
      expect(first.args[0]).toMatch(/entry\.mjs$/);
      const second = await resolveLaunch(config, { repoRoot: dir, cacheRoot });
      expect(second.command).toBe(first.command);
      expect(second.cwd).toBe(first.cwd);
    },
    60_000,
  );
});
