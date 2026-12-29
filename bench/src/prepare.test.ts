import { execFile } from "node:child_process";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

import { describe, expect, it } from "vitest";

import { resolveLaunch } from "./prepare.js";
import { parseServerConfig } from "./server-config.js";

const exec = promisify(execFile);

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

  it("accepts git prepare with a Python venv install", () => {
    const config = parseServerConfig({
      id: "git-python-fixture",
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
      prepare: {
        kind: "git",
        repository: "https://example.invalid/fixture.git",
        commit: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        python: true,
        build: [],
        bin: ".venv/bin/python",
      },
      reproduce: ["python3 -m venv .venv && .venv/bin/pip install ."],
    });
    expect(config.prepare).toEqual({
      kind: "git",
      repository: "https://example.invalid/fixture.git",
      commit: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      python: true,
      build: [],
      bin: ".venv/bin/python",
    });
  });

  it("accepts git prepare that installs pyproject dependencies without pip install .", () => {
    const config = parseServerConfig({
      id: "git-python-deps-fixture",
      title: "Fixture",
      repository: "https://example.invalid/fixture",
      version: "0",
      command: ".venv/bin/python",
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
      configFiles: { entry: "entry.py" },
      prepare: {
        kind: "git",
        repository: "https://example.invalid/fixture.git",
        commit: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        python: true,
        pythonInstall: "deps",
        build: ["npm", "run", "build"],
        bin: ".venv/bin/python",
      },
      reproduce: ["pip install deps"],
    });
    expect(config.prepare).toEqual({
      kind: "git",
      repository: "https://example.invalid/fixture.git",
      commit: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      python: true,
      pythonInstall: "deps",
      build: ["npm", "run", "build"],
      bin: ".venv/bin/python",
    });
  });

  it("rejects pythonInstall without python true", () => {
    expect(() =>
      parseServerConfig({
        id: "bad-python-install",
        title: "Fixture",
        repository: "https://example.invalid/fixture",
        version: "0",
        command: "bin/server",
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
        prepare: {
          kind: "git",
          repository: "https://example.invalid/fixture.git",
          commit: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
          pythonInstall: "deps",
          build: ["npm", "run", "build"],
          bin: "bin/server",
        },
      }),
    ).toThrow("prepare git pythonInstall needs python true");
  });

  it("rejects git prepare without a build when python is not set", () => {
    expect(() =>
      parseServerConfig({
        id: "bad-git",
        title: "Fixture",
        repository: "https://example.invalid/fixture",
        version: "0",
        command: "bin/server",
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
        prepare: {
          kind: "git",
          repository: "https://example.invalid/fixture.git",
          commit: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
          build: [],
          bin: "bin/server",
        },
      }),
    ).toThrow("prepare git needs a non-empty build unless python is true");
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

describe("git python prepare", () => {
  it(
    "clones a pinned checkout, installs a venv, and launches the Python bin",
    async () => {
      const dir = await mkdtemp(join(tmpdir(), "bench-git-python-"));
      const repo = join(dir, "repo");
      await mkdir(repo);
      await writeFile(
        join(repo, "pyproject.toml"),
        [
          "[project]",
          'name = "bench-python-fixture"',
          'version = "0.0.1"',
          'requires-python = ">=3.12"',
          "",
          "[build-system]",
          'requires = ["setuptools"]',
          'build-backend = "setuptools.build_meta"',
          "",
        ].join("\n"),
      );
      await exec("git", ["init"], { cwd: repo });
      await exec("git", ["config", "user.email", "bench@example.invalid"], { cwd: repo });
      await exec("git", ["config", "user.name", "Bench"], { cwd: repo });
      await exec("git", ["add", "pyproject.toml"], { cwd: repo });
      await exec("git", ["commit", "-m", "fixture"], { cwd: repo });
      const commit = (await exec("git", ["rev-parse", "HEAD"], { cwd: repo })).stdout.trim();
      const cacheRoot = join(dir, "cache");
      const config = parseServerConfig({
        id: "git-python-fixture",
        title: "Fixture",
        repository: repo,
        version: "0.0.1",
        command: ".venv/bin/python",
        args: ["-c", "print('ok')"],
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
        prepare: {
          kind: "git",
          repository: repo,
          commit,
          python: true,
          build: [],
          bin: ".venv/bin/python",
        },
        reproduce: ["python3 -m venv .venv && .venv/bin/pip install ."],
      });
      const launch = await resolveLaunch(config, { repoRoot: dir, cacheRoot });
      expect(launch.command).toBe(join(cacheRoot, "git-python-fixture", "src", ".venv", "bin", "python"));
      expect(launch.cwd).toBe(join(cacheRoot, "git-python-fixture", "src"));
      const printed = await exec(launch.command, launch.args, { cwd: launch.cwd });
      expect(printed.stdout.trim()).toBe("ok");
    },
    120_000,
  );
});

describe("FHIR URL substitution", () => {
  it("splits the FHIR base URL into origin and path placeholders", async () => {
    const dir = await mkdtemp(join(tmpdir(), "bench-fhir-parts-"));
    const config = parseServerConfig({
      id: "origin-fixture",
      title: "Fixture",
      repository: "https://example.invalid/fixture",
      version: "0",
      command: "fixture-bin",
      args: ["${FHIR_PATH}"],
      env: {
        FHIR_SERVER_HOST: "${FHIR_ORIGIN}",
        FHIR_BASE_URL: "${FHIR_PATH}",
        FHIR_SERVER_URL: "${FHIR_BASE_URL}",
      },
      cwd: "repo",
      fhirBaseUrl: "http://127.0.0.1:8080/fhir",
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
      reproduce: ["fixture"],
    });
    const launch = await resolveLaunch(config, {
      repoRoot: dir,
      cacheRoot: join(dir, "cache"),
      fhirBaseUrl: "http://127.0.0.1:4123/fhir",
    });
    expect(launch.args).toEqual(["/fhir"]);
    expect(launch.env.FHIR_SERVER_HOST).toBe("http://127.0.0.1:4123");
    expect(launch.env.FHIR_BASE_URL).toBe("/fhir");
    expect(launch.env.FHIR_SERVER_URL).toBe("http://127.0.0.1:4123/fhir");
  });
});
