import Link from "next/link";
import { ArrowRight } from "lucide-react";

import Hero from "@/components/Hero";
import Navbar from "@/components/Navbar";
import { SignupForm } from "@/components/SignupForm";
import { ApprovalReplay } from "@/components/approval-replay";
import { CodeBlock } from "@/components/docs/code-block";
import { Faq } from "@/components/faq";
import { SiteFooter } from "@/components/site-footer";
import { Walkthroughs } from "@/components/walkthroughs";
import {
  CHART_SECTION_COUNT,
  US_CORE_READABLE_TYPES,
  US_CORE_TYPES_COVERED,
  US_CORE_VERSION,
  US_CORE_TYPES_REMAINING,
} from "@/lib/coverage";
import { productFaq } from "@/lib/faq";
import recording from "@/public/demo/approve-and-decline.proof.json";

export default function Home() {
  const { snapshots } = recording;
  const { value, unit } = snapshots.approved.approvedObservation.valueQuantity;
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <section id="safety" className="border-b bg-muted/35">
          <div className="container grid items-center gap-8 py-14 md:grid-cols-[1.15fr_1fr] sm:py-18 lg:gap-20">
            <div>
              <p className="section-kicker">How it works</p>
              <h2 className="section-heading mt-5">One reading, proposed twice.</h2>
              <p className="mt-4 max-w-lg text-lg leading-8 text-muted-foreground">
                A reviewer approves Maria’s heart rate, then catches a duplicate.
                Step through the recorded decisions and see what the FHIR server returned after each one.
              </p>
              <p className="mt-4 text-sm text-muted-foreground">This replay uses saved responses and makes no changes.</p>
              <Link href="/approval-gated-writes" className="text-link mt-6">
                How approvals work <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
            <ApprovalReplay
              before={snapshots.pending.observationCount}
              approved={snapshots.approved.observationCount}
              canceled={snapshots.canceled.observationCount}
              measurement={`${value} ${unit}`}
            />
          </div>
        </section>
        <section id="mcp" className="border-b">
          <div id="start" className="container grid gap-8 py-14 sm:py-18 md:grid-cols-2 lg:gap-16">
            <div>
              <p className="section-kicker">For developers</p>
              <h2 className="section-heading mt-5">Try it in your assistant</h2>
              <p className="mt-4 max-w-lg text-lg leading-8 text-muted-foreground">
                Run this command, then add the printed configuration to your MCP client.
                You’ll get four synthetic patients in memory. Changes disappear when the server stops.
              </p>
              <CodeBlock language="Terminal" code="npx -y @lastehr/mcp init --demo" />
              <div className="flex flex-wrap gap-x-6 gap-y-4">
                <Link className="text-link" href="/docs/mcp">MCP setup <ArrowRight className="size-4" /></Link>
                <Link className="text-link" href="/docs/quickstart">Run the web app <ArrowRight className="size-4" /></Link>
              </div>
            </div>
            <dl className="divide-y border-y">
              <div id="coverage" className="py-5">
                <dt className="font-semibold">What can an assistant read?</dt>
                <dd className="mt-2 leading-7 text-muted-foreground">
                  Last supports {CHART_SECTION_COUNT} patient chart sections. Including linked records, it reads {US_CORE_TYPES_COVERED} of {US_CORE_READABLE_TYPES} resource types in US Core {US_CORE_VERSION}. The gaps are {US_CORE_TYPES_REMAINING.join(" and ")}.
                  {" "}<Link className="text-link" href="/docs/fhir-coverage">See coverage</Link>
                </dd>
              </div>
              <div className="py-5">
                <dt className="font-semibold">When can it write?</dt>
                <dd className="mt-2 leading-7 text-muted-foreground">
                  The MCP server is read-only by default. The demo opts into proposals.
                  Your client must support approval prompts and collect your decision.
                  {" "}<Link className="text-link" href="/benchmark">Inspect the benchmark</Link>
                </dd>
              </div>
              <div id="integrations" className="py-5">
                <dt className="font-semibold">Which backend should I use?</dt>
                <dd className="mt-2 leading-7 text-muted-foreground">
                  Choose Medplum for authenticated access or HAPI FHIR for a local test. Epic and Oracle Health support is limited to experimental sandboxes.
                  {" "}<Link className="text-link" href="/docs/support">All integrations</Link>
                </dd>
              </div>
            </dl>
          </div>
        </section>
        <Walkthroughs />
        <Faq items={productFaq} heading="Common questions" />
        <section className="border-b">
          <details className="container py-6">
            <summary className="cursor-pointer font-medium">Get updates about a hosted version</summary>
            <div className="mt-4 max-w-md">
              <p className="mb-4 text-sm text-muted-foreground">Last is self-hosted today. Leave your details for an email when a hosted service is available.</p>
              <SignupForm />
            </div>
          </details>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
