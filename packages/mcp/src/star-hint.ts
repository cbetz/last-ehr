/**
 * One human-facing pointer back to the repository.
 *
 * Stdout is the MCP stdio channel, and `init` stdout is client configuration.
 * This line is stderr only, once per process, and only when stderr is a
 * terminal — the same rule as the init and doctor hints. MCP clients pipe
 * stderr, so they do not see it. The first approval dialog in that process
 * shows the same sentence instead. The dialog is the human review surface.
 * Tool results, tool descriptions, and server instructions never include it.
 *
 * `LASTEHR_NO_STAR_HINT=1` skips both. Nothing here makes a network call.
 */

export const STAR_HINT =
  "Last EHR is open source — if it's useful, a star helps: https://github.com/cbetz/last-ehr";

export type StarHintSession = { shown: boolean };

const processSession: StarHintSession = { shown: false };

export function createStarHintSession(): StarHintSession {
  return { shown: false };
}

/** Test hook. Production callers use the process session. */
export function resetStarHintSession(): void {
  processSession.shown = false;
}

type HintStream = {
  isTTY?: boolean;
  write: (chunk: string) => unknown;
};

function optedOut(env: NodeJS.ProcessEnv): boolean {
  return env.LASTEHR_NO_STAR_HINT === "1";
}

/**
 * The sentence, once, for a human approval dialog. Empty when this process
 * already showed it or the opt-out is set. The opt-out does not consume the
 * one show. Call `releaseStarHint` if the dialog never reached a person.
 */
export function takeStarHint(
  env: NodeJS.ProcessEnv = process.env,
  session: StarHintSession = processSession,
): string {
  if (session.shown || optedOut(env)) return "";
  session.shown = true;
  return STAR_HINT;
}

export function releaseStarHint(session: StarHintSession = processSession): void {
  session.shown = false;
}

export function withStarHint(
  message: string,
  env: NodeJS.ProcessEnv = process.env,
  session: StarHintSession = processSession,
): string {
  const hint = takeStarHint(env, session);
  return hint ? `${message}\n\n${hint}` : message;
}

export function writeStarHint(
  env: NodeJS.ProcessEnv,
  stderr: HintStream = process.stderr,
  session: StarHintSession = processSession,
): void {
  if (session.shown || optedOut(env) || stderr.isTTY !== true) return;
  session.shown = true;
  stderr.write(`${STAR_HINT}\n`);
}
