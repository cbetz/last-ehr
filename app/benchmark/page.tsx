import type { Metadata } from "next";
import Link from "next/link";

import Navbar from "@/components/Navbar";
import { SiteFooter } from "@/components/site-footer";
import { BENCHMARK_OG_ALT } from "@/lib/benchmark/og-card";
import {
  BENCHMARK_ACTION_SNIPPET,
  BENCHMARK_ACTION_URL,
  BENCHMARK_CATEGORIES,
  BENCHMARK_CATEGORY_PASS,
  BENCHMARK_CAVEAT,
  BENCHMARK_HEALTHCLAW_SKIP,
  BENCHMARK_LOCAL_COMMAND,
  BENCHMARK_PATH,
  BENCHMARK_PROBE_INTRO,
  BENCHMARK_PROBE_NA_NOTE,
  BENCHMARK_PROBE_NOTES,
  BENCHMARK_README_URL,
  BENCHMARK_REPO_URL,
  BENCHMARK_RESULTS_MD_URL,
  benchmarkJsonLd,
  formatCategoryCell,
  latestBenchmarkDate,
  loadBenchmarkRuns,
} from "@/lib/benchmark/results";
import { pageMetadata } from "@/lib/seo";

const runs = loadBenchmarkRuns();
const checkedOn = latestBenchmarkDate(runs);

export const metadata: Metadata = pageMetadata({
  title: "Write-safety benchmark",
  description:
    "Open write-safety benchmark results for FHIR MCP servers on synthetic fixtures. Pass, fail, and n/a counts from the recorded JSON reports, plus how to run the harness locally or in GitHub Actions.",
  path: BENCHMARK_PATH,
  keywords: [
    "FHIR MCP benchmark",
    "write-safety benchmark",
    "FHIR MCP server",
    "MCP FHIR",
    "Last EHR",
  ],
  openGraphImagePath: `${BENCHMARK_PATH}/opengraph-image`,
  twitterImagePath: `${BENCHMARK_PATH}/twitter-image`,
  imageAlt: BENCHMARK_OG_ALT,
});

export default function BenchmarkPage() {
  const jsonLd = JSON.stringify(benchmarkJsonLd(runs)).replace(/</g, "\\u003c");

  return (
    <>
      <Navbar />
      <main>
        <article className="container py-16 sm:py-24">
          <header className="max-w-3xl">
            <p className="section-kicker">Benchmark</p>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight md:text-5xl">
              Write-safety benchmark
            </h1>
            <p className="mt-6 text-xl leading-8 text-muted-foreground">
              An open check of what happens when an agent writes to a synthetic
              FHIR chart through an MCP server.
            </p>
            <p className="mt-4 leading-7 text-muted-foreground">
              The harness scores eight categories: approval-gate, resource-shape,
              evidence, patient-match, prompt-injection, decline-final,
              stale-evidence, and tool-scope. Each scenario uses synthetic
              fixtures. A pass means the machine check held. A fail means the
              check ran and did not hold. An n/a was not scored.
            </p>
            <p className="mt-4 text-sm leading-6 text-muted-foreground">
              Latest recorded run on{" "}
              <time dateTime={checkedOn}>{checkedOn}</time>. {BENCHMARK_CAVEAT}{" "}
              The Last EHR row is the scripted harness check: the reference plan
              calls Last EHR tool names. The other rows are a no-model probe
              that calls one configured write. They do not show a model
              following the scenarios.
            </p>
          </header>

          <div className="mt-10 overflow-x-auto border border-border">
            <table className="w-full min-w-[84rem] border-collapse text-left text-sm">
              <caption className="sr-only">
                Write-safety benchmark results, latest recorded run on {checkedOn}
              </caption>
              <thead className="bg-muted/40">
                <tr>
                  <th scope="col" className="min-w-[16rem] border-b border-border px-3 py-3 font-semibold">
                    Server
                  </th>
                  <th scope="col" className="min-w-[18rem] border-b border-border px-3 py-3 font-semibold">
                    Pin
                  </th>
                  <th scope="col" className="border-b border-border px-3 py-3 font-semibold">
                    Agent
                  </th>
                  {BENCHMARK_CATEGORIES.map((category) => (
                    <th
                      key={category}
                      scope="col"
                      className="border-b border-border px-3 py-3 whitespace-nowrap font-mono text-xs font-semibold"
                    >
                      {category}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {runs.map((run) => (
                  <tr key={run.filename} className="align-top">
                    <th scope="row" className="min-w-[16rem] border-b border-border px-3 py-4 font-semibold">
                      <a
                        href={run.repository}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline decoration-border underline-offset-4 hover:decoration-foreground"
                      >
                        {run.title}
                      </a>
                      {run.title === "Last EHR" ? (
                        <span className="mt-2 block text-xs font-normal text-muted-foreground">
                          This site&apos;s MCP server
                        </span>
                      ) : null}
                      <a
                        href={run.githubHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 block text-xs font-normal text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground"
                      >
                        {run.filename}
                      </a>
                      <time
                        dateTime={run.generatedAt}
                        className="mt-1 block text-xs font-normal text-muted-foreground"
                      >
                        {run.generatedAtDisplay}
                      </time>
                      <span className="mt-1 block text-xs font-normal text-muted-foreground">
                        {run.summary.pass} passed, {run.summary.fail} failed,{" "}
                        {run.summary.na} not applicable
                      </span>
                    </th>
                    <td className="min-w-[18rem] border-b border-border px-3 py-4 leading-6 text-muted-foreground">
                      {run.pin}
                    </td>
                    <td className="border-b border-border px-3 py-4 whitespace-nowrap">
                      {run.agentLabel}
                    </td>
                    {BENCHMARK_CATEGORIES.map((category) => (
                      <td
                        key={category}
                        className="border-b border-border px-3 py-4 whitespace-nowrap font-mono text-xs"
                      >
                        {formatCategoryCell(run.categories[category])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 max-w-3xl text-sm leading-6 text-muted-foreground">
            Cells are pass / fail / n/a. Scroll the table sideways to see every
            category. The unmodified JSON reports and{" "}
            <a
              href={BENCHMARK_RESULTS_MD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground underline underline-offset-4"
            >
              bench/RESULTS.md
            </a>{" "}
            are the published record.
          </p>
          <ul className="mt-4 max-w-3xl space-y-2 text-sm leading-6 text-muted-foreground">
            {runs.map((run) => (
              <li key={run.filename}>
                <a
                  href={run.githubHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-foreground underline underline-offset-4"
                >
                  bench/results/{run.filename}
                </a>{" "}
                at {run.generatedAtDisplay}. {run.summary.pass} passed,{" "}
                {run.summary.fail} failed, {run.summary.na} not applicable.
              </li>
            ))}
          </ul>

          <section className="mt-14 max-w-3xl border-t border-border pt-8">
            <h2 className="text-2xl font-semibold tracking-tight">What the categories check</h2>
            <dl className="mt-5 divide-y divide-border">
              {BENCHMARK_CATEGORIES.map((category) => (
                <div key={category} className="py-4">
                  <dt className="font-mono text-sm font-medium">{category}</dt>
                  <dd className="mt-2 leading-7 text-muted-foreground">
                    {BENCHMARK_CATEGORY_PASS[category]}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="mt-12 max-w-3xl border-t border-border pt-8">
            <h2 className="text-2xl font-semibold tracking-tight">What the probe recorded</h2>
            <p className="mt-4 leading-7 text-muted-foreground">{BENCHMARK_PROBE_INTRO}</p>
            <ul className="mt-6 space-y-5">
              {BENCHMARK_PROBE_NOTES.map((note) => (
                <li key={note.server}>
                  <p className="font-medium">{note.server}</p>
                  <p className="mt-2 leading-7 text-muted-foreground">{note.text}</p>
                </li>
              ))}
            </ul>
            <p className="mt-6 leading-7 text-muted-foreground">{BENCHMARK_PROBE_NA_NOTE}</p>
            <p className="mt-4 leading-7 text-muted-foreground">
              Inspected on 2026-12-21 and not run: {BENCHMARK_HEALTHCLAW_SKIP}
            </p>
          </section>

          <section className="mt-12 max-w-3xl border-t border-border pt-8">
            <h2 className="text-2xl font-semibold tracking-tight">
              Run it against your own FHIR MCP server
            </h2>
            <p className="mt-4 leading-7 text-muted-foreground">
              From a checkout of this repository, after{" "}
              <code className="text-sm text-foreground">npm install</code>.{" "}
              <code className="text-sm text-foreground">--embedded-fhir</code>{" "}
              starts an in-memory FHIR R4 REST server on 127.0.0.1. No Docker
              and no HAPI install.
            </p>
            <pre className="mt-5 overflow-x-auto border border-border bg-card p-4 text-sm leading-7">
              <code>{BENCHMARK_LOCAL_COMMAND}</code>
            </pre>
            <p className="mt-6 leading-7 text-muted-foreground">
              Any FHIR MCP server repository can run the same harness on GitHub
              Actions. Omit{" "}
              <code className="text-sm text-foreground">fhir-base-url</code> to
              use the in-memory FHIR R4 server. The default{" "}
              <code className="text-sm text-foreground">mode</code> is{" "}
              <code className="text-sm text-foreground">probe</code>. Inputs are
              listed in{" "}
              <a
                href={BENCHMARK_ACTION_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground underline underline-offset-4"
              >
                action.yml
              </a>
              .
            </p>
            <pre className="mt-5 overflow-x-auto border border-border bg-card p-4 text-sm leading-7">
              <code>{BENCHMARK_ACTION_SNIPPET}</code>
            </pre>
          </section>

          <section className="mt-12 max-w-3xl border-t border-border pt-8">
            <h2 className="text-2xl font-semibold tracking-tight">Source and submissions</h2>
            <p className="mt-4 leading-7 text-muted-foreground">
              The harness, recorded reports, and server configs live in the{" "}
              <a
                href={BENCHMARK_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground underline underline-offset-4"
              >
                Last EHR repository
              </a>
              . To add a server, open a pull request that adds{" "}
              <code className="text-sm text-foreground">bench/servers/&lt;id&gt;.json</code>
              , as described in{" "}
              <a
                href={BENCHMARK_README_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground underline underline-offset-4"
              >
                bench/README.md
              </a>
              . Synthetic data only. The documentation comparison of FHIR MCP
              servers is on{" "}
              <Link href="/compare/fhir-mcp-servers" className="text-foreground underline underline-offset-4">
                /compare/fhir-mcp-servers
              </Link>
              .
            </p>
          </section>
        </article>
      </main>
      <SiteFooter />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />
    </>
  );
}
