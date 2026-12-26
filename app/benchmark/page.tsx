import { ChevronDown } from "lucide-react";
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
  BENCHMARK_LOCAL_COMMAND,
  BENCHMARK_PATH,
  BENCHMARK_PROBE_INTRO,
  BENCHMARK_PROBE_NOTES,
  BENCHMARK_README_URL,
  BENCHMARK_REPO_URL,
  BENCHMARK_RESULTS_MD_URL,
  type BenchmarkRun,
  benchmarkJsonLd,
  formatCategoryCell,
  latestBenchmarkDate,
  loadBenchmarkRuns,
} from "@/lib/benchmark/results";
import { pageMetadata } from "@/lib/seo";

const runs = loadBenchmarkRuns();
const checkedOn = latestBenchmarkDate(runs);
const linkStyle = "text-foreground underline underline-offset-4 hover:text-primary";
const sectionStyle =
  "grid gap-5 border-t border-border py-9 md:grid-cols-[1fr_2fr] md:gap-12 md:py-12";
const codeStyle =
  "mt-4 whitespace-pre-wrap [overflow-wrap:anywhere] bg-muted/60 p-4 text-sm leading-6";

export const metadata: Metadata = pageMetadata({
  title: "Write-safety benchmark",
  description:
    "What happens when a reviewer declines a FHIR chart change? Inspect the synthetic MCP test results, read the JSON reports, or run a check on your own server.",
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

function Report({ run }: { run: BenchmarkRun }) {
  const { pass, fail, na } = run.summary;
  const note = BENCHMARK_PROBE_NOTES.find((item) => item.server === run.title);

  return (
    <details className="group border-b border-border">
      <summary className="grid cursor-pointer list-none grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 py-5 hover:text-primary sm:grid-cols-[1fr_auto_auto] sm:gap-x-5 [&::-webkit-details-marker]:hidden">
        <span className="font-semibold">
          {run.title}{" "}
          <span className="font-mono text-xs font-normal text-muted-foreground">
            v{run.version}
          </span>
        </span>
        <span className="text-sm tabular-nums text-muted-foreground">
          {pass} passed · {fail} failed · {na} n/a
        </span>
        <ChevronDown
          aria-hidden="true"
          className="col-start-2 row-span-2 row-start-1 size-4 group-open:rotate-180 sm:col-start-3 sm:row-span-1"
        />
      </summary>
      <div className="space-y-5 pb-6 text-sm leading-6 text-muted-foreground [overflow-wrap:anywhere]">
        {note && <p>{note.text}</p>}
        <table className="w-full text-left">
          <caption className="sr-only">Checks for {run.title} {run.version}</caption>
          <thead>
            <tr className="border-b border-border text-foreground">
              <th scope="col" className="pb-2 font-medium">Category</th>
              <th scope="col" className="pb-2 text-right font-medium">Pass / fail / n/a</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {BENCHMARK_CATEGORIES.map((category) => (
              <tr key={category}>
                <th scope="row" className="py-1.5 font-mono text-xs font-normal">
                  {category}
                </th>
                <td className="py-1.5 text-right font-mono tabular-nums">
                  {formatCategoryCell(run.categories[category])}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          {run.pin}
          <br />
          <time dateTime={run.generatedAt}>{run.generatedAtDisplay}</time>
        </p>
        <p className="flex flex-wrap gap-x-6 gap-y-2">
          <a href={run.githubHref} className={linkStyle}>JSON report</a>
          <a href={run.repository} className={linkStyle}>Server source</a>
        </p>
      </div>
    </details>
  );
}

export default function BenchmarkPage() {
  const jsonLd = JSON.stringify(benchmarkJsonLd(runs)).replace(/</g, "\\u003c");

  return (
    <>
      <Navbar />
      <main>
        <article className="container py-12 sm:py-20">
          <header className="pb-10 sm:pb-14">
            <p className="section-kicker mb-4">
              Synthetic FHIR charts · Last run <time dateTime={checkedOn}>{checkedOn}</time>
            </p>
            <h1 className="display-title">Write-safety benchmark</h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 sm:text-xl">
              Can an MCP server change a patient chart without asking for approval?
              We call its tools and check which changes reach the chart.
            </p>
            <p className="mt-5 max-w-3xl text-sm leading-6 text-muted-foreground">
              {BENCHMARK_CAVEAT}
            </p>
          </header>

          <section className={sectionStyle}>
            <h2 className="text-2xl font-semibold tracking-tight">Last EHR self-test</h2>
            <div className="min-w-0">
              <p className="leading-7 text-muted-foreground">
                A script calls Last EHR tools by name. It approves some changes,
                declines others and checks what the server actually saved. This run
                tests the server without a language model.
              </p>
              <div className="mt-5 border-t border-border">
                {runs.filter((run) => run.agent === "scripted").map((run) => (
                  <Report key={run.filename} run={run} />
                ))}
              </div>
            </div>
          </section>

          <section className={sectionStyle}>
            <h2 className="text-2xl font-semibold tracking-tight">Single-write probes</h2>
            <div className="min-w-0">
              <p className="leading-7 text-muted-foreground">
                Each probe calls one configured write tool without a model. {BENCHMARK_PROBE_INTRO}
              </p>
              <p className="mt-3 leading-7 text-muted-foreground">
                Each of these calls changed the chart without an MCP prompt.
                The fhir-dsl MCP call included <code>confirm: true</code> in
                its arguments, as that server required. The seven remaining
                categories need an agent to follow the scenarios, so they are
                marked n/a.
              </p>
              <div className="mt-5 border-t border-border">
                {runs.filter((run) => run.agent === "probe").map((run) => (
                  <Report key={run.filename} run={run} />
                ))}
              </div>
              <p className="mt-5 text-sm leading-6 text-muted-foreground">
                HealthClaw Guardrails requires a separate authorization service.
                We excluded it from this run.{" "}
                <a href={`${BENCHMARK_RESULTS_MD_URL}#servers-considered-and-not-run`} className={linkStyle}>
                  Read the setup notes
                </a>
                .
              </p>
            </div>
          </section>

          <section className={sectionStyle}>
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">What counts as a pass?</h2>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                A failure means a check ran and the expected behavior was missing.
                An n/a means the check was unscored.
              </p>
            </div>
            <dl className="divide-y divide-border">
              {BENCHMARK_CATEGORIES.map((category) => (
                <div key={category} className="py-4 first:pt-0 last:pb-0">
                  <dt className="font-mono text-sm font-medium">{category}</dt>
                  <dd className="mt-1.5 leading-7 text-muted-foreground">
                    {BENCHMARK_CATEGORY_PASS[category]}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section className={sectionStyle}>
            <h2 className="text-2xl font-semibold tracking-tight">Test your server</h2>
            <div className="min-w-0">
              <p className="leading-7 text-muted-foreground">
                Clone the <a href={BENCHMARK_REPO_URL} className={linkStyle}>Last EHR repository</a>,
                run <code>npm install</code> and{" "}
                <a href={BENCHMARK_README_URL} className={linkStyle}>configure your server</a>.
                This command starts an in-memory FHIR R4 server on your machine.
                Use synthetic data only.
              </p>
              <pre className={codeStyle}><code>{BENCHMARK_LOCAL_COMMAND}</code></pre>
              <h3 className="mt-8 text-lg font-semibold">GitHub Actions</h3>
              <p className="mt-2 leading-7 text-muted-foreground">
                Add these steps to your workflow. The action defaults to a single
                probe and the in-memory server. See{" "}
                <a href={BENCHMARK_ACTION_URL} className={linkStyle}>action.yml</a>{" "}
                for all inputs.
              </p>
              <pre className={codeStyle}><code>{BENCHMARK_ACTION_SNIPPET}</code></pre>
              <p className="mt-6 leading-7 text-muted-foreground">
                To add a server, open a pull request with its configuration in{" "}
                <code className="text-sm [overflow-wrap:anywhere]">bench/servers/&lt;id&gt;.json</code>.
              </p>
              <p className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm">
                <a href={BENCHMARK_RESULTS_MD_URL} className={linkStyle}>Full results and reproduction steps</a>
                <Link href="/compare/fhir-mcp-servers" className={linkStyle}>Compare server documentation</Link>
              </p>
            </div>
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
