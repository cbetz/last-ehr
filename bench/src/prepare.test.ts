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
});
