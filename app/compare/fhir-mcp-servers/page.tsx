import type { Metadata } from "next";
import Link from "next/link";

import Navbar from "@/components/Navbar";
import { SiteFooter } from "@/components/site-footer";
import { pageMetadata } from "@/lib/seo";
import {
  FHIR_MCP_COMPARISON_CHECKED_ON,
  FHIR_MCP_COMPARISON_PATH,
  fhirMcpComparisonJsonLd,
  fhirMcpServers,
} from "@/lib/compare/fhir-mcp-servers";

export const metadata: Metadata = pageMetadata({
  title: "FHIR MCP servers compared",
  description:
    "Alphabetical comparison of open-source FHIR MCP servers: language, FHIR backends, reads, writes, human approval, license, and last commit. Checked on 2026-11-11.",
  path: FHIR_MCP_COMPARISON_PATH,
  keywords: [
    "FHIR MCP server",
    "FHIR MCP servers",
    "MCP FHIR",
    "FHIR MCP servers compared",
    "Last EHR",
  ],
});

export default function FhirMcpServersPage() {
  const jsonLd = JSON.stringify(fhirMcpComparisonJsonLd()).replace(/</g, "\\u003c");

  return (
    <>
      <Navbar />
      <main>
        <article className="container py-12 sm:py-18">
          <header className="max-w-3xl">
            <p className="section-kicker">Comparison</p>
            <h1 className="display-title mt-5">
              FHIR MCP servers compared
            </h1>
            <p className="mt-6 text-lg leading-8 text-muted-foreground">
              Which servers can write to a FHIR chart, and which ask for approval?
              This snapshot compares what each project documented on the date below.
            </p>
            <p className="mt-4 text-sm leading-6 text-muted-foreground">
              Checked on <time dateTime={FHIR_MCP_COMPARISON_CHECKED_ON}>{FHIR_MCP_COMPARISON_CHECKED_ON}</time>.
              Rows are alphabetical. “Not described” means the README didn’t say.
              Last commit refers to the default branch. Package versions come from npm or PyPI.
              {" "}<Link className="text-link" href="/benchmark">See separate test results</Link>
            </p>
          </header>
          <section aria-label="Server comparison" className="mt-10 divide-y border-y">
            {fhirMcpServers.map((server) => (
              <details key={server.href} className="group py-5">
                <summary className="grid cursor-pointer list-none grid-cols-[1fr_auto] gap-x-7 gap-y-2 lg:grid-cols-[1fr_2fr_auto]">
                  <span className="font-semibold group-open:text-primary">{server.name}</span>
                  <span className="text-sm leading-6 text-muted-foreground">
                    <span className="font-medium text-foreground">Human approval</span> · {server.humanApproval}
                  </span>
                  <span aria-hidden="true" className="col-start-2 row-start-1 self-start text-xl group-open:rotate-45 lg:col-start-3">+</span>
                </summary>
                <div className="mt-5 grid gap-6 rounded-lg bg-muted/40 p-5 text-sm leading-6 [overflow-wrap:anywhere] lg:grid-cols-[1fr_2fr]">
                  <div>
                    <a className="text-link" href={server.href}>Repository</a>
                    {server.packageHref && server.packageLabel && (
                      <a className="mt-2 block underline underline-offset-4" href={server.packageHref}>{server.packageLabel}</a>
                    )}
                    <p className="mt-2">{server.language} · {server.license}</p>
                    <a href={server.lastCommitHref} className="underline underline-offset-4">Last commit on <time dateTime={server.lastCommit}>{server.lastCommit}</time></a>
                    <h3 className="mt-5 font-medium">Sources</h3>
                    {server.sources.map((source) => (
                      <a key={source.href} href={source.href} className="block text-muted-foreground underline underline-offset-4">{source.label}</a>
                    ))}
                  </div>
                  <dl className="space-y-4">
                    {[["FHIR backends", server.backends], ["Reads", server.reads], ["Writes", server.writes]].map(([key, detail]) => (
                      <div key={key}>
                        <dt className="font-semibold">{key}</dt>
                        <dd className="text-muted-foreground">{detail}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </details>
            ))}
          </section>
          <p className="mt-6 text-sm leading-6 text-muted-foreground">
            Open a row for supported backends, tools and sources. Each entry reflects its documentation on the date above.
            See the <Link href="/#faq" className="text-link">FAQ</Link> or <Link href="/docs/mcp" className="text-link">MCP setup guide</Link> to try Last.
          </p>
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
