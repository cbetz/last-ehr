/**
 * Install a pinned third-party server into bench/.cache and build the
 * stdio command. The cache is local and gitignored. The published reproduce
 * lines stay in the server config.
 */

import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { promisify } from "node:util";

import type { ServerConfig } from "./server-config.js";

const exec = promisify(execFile);

export type Launch = {
  command: string;
  args: string[];
  env: Record<string, string>;
  cwd: string;
  fhirBaseUrl: string;
};

async function run(command: string, args: string[], cwd?: string): Promise<string> {
  try {
    const result = await exec(command, args, { cwd, encoding: "utf8", timeout: 600_000 });
    return result.stdout;
  } catch (error) {
    const message = error instanceof Error ? error.message : "prepare failed";
    throw new Error(message.split("\n").filter(Boolean).slice(-4).join(" ").slice(0, 400) || "prepare failed");
  }
}

async function prepareBin(config: ServerConfig, cacheRoot: string): Promise<{ command: string; cwd?: string }> {
  const prepare = config.prepare;
  if (!prepare) return { command: config.command === "node" ? process.execPath : config.command };
  const root = join(cacheRoot, config.id);
  if (prepare.kind === "pip") {
    const venv = join(root, "venv");
    const bin = join(venv, "bin", prepare.bin);
    if (!existsSync(bin)) {
      await run("python3", ["-m", "venv", venv]);
      await run(join(venv, "bin", "pip"), ["install", prepare.package]);
    }
    if (!existsSync(bin)) throw new Error(`pip install did not provide ${prepare.bin}`);
    return { command: bin, cwd: root };
  }
  if (prepare.kind === "npm") {
    const prefix = join(root, "npm");
    const modules = join(prefix, "node_modules");
    const bin = prepare.bin ? join(modules, ".bin", prepare.bin) : undefined;
    const stamp = join(prefix, ".package");
    const installed = existsSync(stamp) ? (await readFile(stamp, "utf8")).trim() : "";
    const ready = installed === prepare.package && (bin ? existsSync(bin) : existsSync(modules));
    if (!ready) {
      await mkdir(prefix, { recursive: true });
      await writeFile(join(prefix, "package.json"), `${JSON.stringify({ name: "bench-npm-cache", private: true }, null, 2)}\n`);
      await run("npm", ["install", "--omit=dev", "--no-fund", "--no-audit", "--ignore-scripts", prepare.package], prefix);
      await writeFile(stamp, `${prepare.package}\n`);
    }
    if (bin) {
      if (!existsSync(bin)) throw new Error(`npm install did not provide ${prepare.bin}`);
      return { command: bin, cwd: prefix };
    }
    if (!existsSync(modules)) throw new Error(`npm install did not provide ${prepare.package}`);
    return { command: config.command === "node" ? process.execPath : config.command, cwd: prefix };
  }
  const src = join(root, "src");
  if (!existsSync(join(src, ".git"))) {
    await run("git", ["clone", prepare.repository, src]);
  }
  const head = (await run("git", ["rev-parse", "HEAD"], src)).trim();
  if (head !== prepare.commit) {
    await run("git", ["fetch", "--depth", "1", "origin", prepare.commit], src);
    await run("git", ["checkout", "--detach", prepare.commit], src);
  }
  if (prepare.python) {
    const venv = join(src, ".venv");
    const python = join(venv, "bin", "python");
    const stamp = join(venv, ".installed");
    const installed = existsSync(stamp) ? (await readFile(stamp, "utf8")).trim() : "";
    const stampValue = prepare.pythonInstall === "deps" ? `${prepare.commit}:deps` : prepare.commit;
    if (!existsSync(python) || installed !== stampValue) {
      if (!existsSync(python)) await run("python3", ["-m", "venv", ".venv"], src);
      await run(join(venv, "bin", "pip"), ["install", "--upgrade", "pip"], src);
      if (prepare.pythonInstall === "deps") {
        const listed = await run(
          python,
          [
            "-c",
            "import pathlib, tomllib; print('\\n'.join(tomllib.loads(pathlib.Path('pyproject.toml').read_text())['project']['dependencies']))",
          ],
          src,
        );
        const deps = listed
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean);
        if (deps.length === 0) throw new Error(`${config.id}: pyproject.toml lists no project dependencies`);
        await run(join(venv, "bin", "pip"), ["install", ...deps], src);
      } else {
        await run(join(venv, "bin", "pip"), ["install", "."], src);
      }
      await writeFile(stamp, `${stampValue}\n`);
    }
  }
  const bin = join(src, prepare.bin);
  const [build, ...buildArgs] = prepare.build;
  if (build) {
    const stampPath = join(src, ".bench-built");
    const stamped = existsSync(stampPath) ? (await readFile(stampPath, "utf8")).trim() : "";
    if (!existsSync(bin) || (prepare.python === true && stamped !== prepare.commit)) {
      await run(build, buildArgs, src);
      await writeFile(stampPath, `${prepare.commit}\n`);
    }
  } else if (!existsSync(bin)) {
    throw new Error(`${config.id}: prepare.build is empty`);
  }
  if (!existsSync(bin)) throw new Error(`${config.id}: build did not produce ${prepare.bin}`);
  return { command: bin, cwd: src };
}

function fhirParts(fhirBaseUrl: string): { origin: string; path: string } {
  const parsed = new URL(fhirBaseUrl);
  return { origin: parsed.origin, path: parsed.pathname.replace(/\/+$/, "") || "/" };
}

function substituteFhir(value: string, fhirBaseUrl: string): string {
  const parts = fhirParts(fhirBaseUrl);
  return value
    .replaceAll("${FHIR_BASE_URL}", fhirBaseUrl)
    .replaceAll("${FHIR_ORIGIN}", parts.origin)
    .replaceAll("${FHIR_PATH}", parts.path);
}

export async function resolveLaunch(
  config: ServerConfig,
  options: { repoRoot: string; fhirBaseUrl?: string; cacheRoot: string },
): Promise<Launch> {
  const fhirBaseUrl = (options.fhirBaseUrl || config.fhirBaseUrl).replace(/\/$/, "");
  const prepared = await prepareBin(config, options.cacheRoot);
  const files: Record<string, string> = {};
  for (const [name, relative] of Object.entries(config.configFiles)) {
    const source = await readFile(resolve(options.repoRoot, relative), "utf8");
    const dir = await mkdtemp(join(tmpdir(), "bench-mcp-"));
    const dest = join(dir, basename(relative));
    await writeFile(dest, substituteFhir(source, fhirBaseUrl));
    files[name] = dest;
  }
  const args = config.args.map((arg) => {
    const configName = arg.match(/^\$\{config:([A-Za-z0-9_-]+)\}$/)?.[1];
    if (configName) {
      const path = files[configName];
      if (!path) throw new Error(`${config.id}: missing config file "${configName}"`);
      return path;
    }
    return substituteFhir(arg, fhirBaseUrl);
  });
  const env: Record<string, string> = {};
  for (const key of ["PATH", "HOME", "TMPDIR", "LANG", "LC_ALL"]) {
    const value = process.env[key];
    if (value) env[key] = value;
  }
  for (const [key, value] of Object.entries(config.env)) {
    env[key] = substituteFhir(value, fhirBaseUrl);
  }
  const cwd = config.cwd === "cache" && prepared.cwd ? prepared.cwd : options.repoRoot;
  return { command: prepared.command, args, env, cwd, fhirBaseUrl };
}
