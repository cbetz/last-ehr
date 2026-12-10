/**
 * One human-facing pointer back to the repository.
 *
 * Stdout is the MCP stdio channel, and `init` stdout is client configuration.
 * This line is stderr only, once per process, and only when stderr is a
 * terminal — the same rule as the init and doctor hints. MCP clients pipe
 * stderr, so they do not see it. The approval dialog, tool results, tool
 * descriptions, and server instructions never include it.
 *
 * `LASTEHR_NO_STAR_HINT=1` skips it. Nothing here makes a network call.
 */

export const STAR_HINT =
  "Last EHR is open source — if it's useful, a star helps: https://github.com/cbetz/last-ehr";

/** Once per process. A skipped write (opt-out or non-terminal) does not consume it. */
let shown = false;

/** Test hook. Production callers share the process flag. */
export function resetStarHintSession(): void {
  shown = false;
}

type HintStream = {
  isTTY?: boolean;
  write: (chunk: string) => unknown;
};

function optedOut(env: NodeJS.ProcessEnv): boolean {
  return env.LASTEHR_NO_STAR_HINT === "1";
}

export function writeStarHint(
  env: NodeJS.ProcessEnv,
  stderr: HintStream = process.stderr,
): void {
  if (shown || optedOut(env) || stderr.isTTY !== true) return;
  shown = true;
  stderr.write(`${STAR_HINT}\n`);
}
