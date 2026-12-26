import Link from "next/link";
import { ArrowRight } from "lucide-react";

import Navbar from "@/components/Navbar";
import { SiteFooter } from "@/components/site-footer";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Roadmap",
  description: "Which chart tools you can use today, what the synthetic Work pilot proves, and the open question of who picks up a saved task.",
  path: "/roadmap",
  type: "website",
  cardTitle: "Last EHR roadmap",
});

const available = [
  ["Chart tools", "Read a patient’s chart, inspect a proposed change and approve or cancel it. The web app supports Medplum and a local HAPI test environment.", "/docs/quickstart"],
  ["MCP server", "Connect your own assistant. It starts with read access. To propose changes, you need to enable writes and use a client that supports approval prompts.", "/docs/mcp"],
  ["Work pilot", "A separate service lets an assistant draft a follow-up, disconnect and return for a verified receipt after a reviewer saves it. Access is limited to synthetic records.", "/docs/assistant-work"],
  ["Write-safety benchmark", "Replay scripted checks and inspect the underlying reports. The tests measure how the software handles writes. They cannot tell you whether a clinical decision was right.", "/benchmark"],
];

export default function RoadmapPage() {
  return (
    <>
      <Navbar />
      <main className="container max-w-4xl py-14 sm:py-20">
        <p className="section-kicker">Roadmap</p>
        <h1 className="display-title mt-5">Who picked up the follow-up?</h1>
        <p className="mt-5 max-w-2xl text-xl leading-8 text-muted-foreground">
          In the <Link href="/#grok-walkthrough" className="underline underline-offset-4">Grok Bot demo</Link>, Last checks that a task reached the chart.
          The next question is whether anyone took responsibility for it.
        </p>
        <section className="mt-12 rounded-lg bg-accent p-6 sm:p-9">
          <h2 className="font-serif text-3xl tracking-tight">An experiment we’d like to run</h2>
          <p className="mt-3 leading-7">
            Send a synthetic lab follow-up to a team’s existing queue. Close the chat.
            Open a different authorized assistant and ask who accepted the request.
            If nobody did, or if the queue can’t tell us, the answer should make that clear.
          </p>
          <p className="mt-4 leading-7">
            We’d like to hear from teams that already have to check these handoffs by hand.
            Please use invented examples only.
          </p>
          <a className="text-link mt-5" href="https://github.com/cbetz/last-ehr/discussions">
            Join the discussion <ArrowRight className="size-4" />
          </a>
        </section>
        <section className="mt-16">
          <h2 className="section-heading">Available today</h2>
          <ul className="mt-6 divide-y border-y">
            {available.map(([title, detail, href]) => (
              <li className="grid gap-2 py-6 sm:grid-cols-[13rem_1fr]" key={title}>
                <Link className="text-link self-start text-base" href={href}>{title} <ArrowRight className="size-4" /></Link>
                <p className="leading-7 text-muted-foreground">{detail}</p>
              </li>
            ))}
          </ul>
          <a href="https://github.com/cbetz/last-ehr/blob/main/ROADMAP.md" className="text-link mt-7">Technical roadmap on GitHub <ArrowRight className="size-4" /></a>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
