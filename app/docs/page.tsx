import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { DocsSearch } from "@/components/docs/docs-search";
import { docsGroups, getDocHref, getDocsByGroup } from "@/lib/docs/registry";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Documentation",
  description: "Start a synthetic FHIR demo, connect an assistant through MCP, review chart permissions and test your integration.",
  path: "/docs",
  type: "website",
  cardTitle: "Last EHR documentation",
});

export default function DocsPage() {
  return (
    <main className="container py-12 sm:py-18">
      <header className="grid gap-8 lg:grid-cols-[1fr_0.8fr] lg:items-center">
        <div>
          <h1 className="display-title">Documentation</h1>
          <p className="mt-3 max-w-xl text-lg leading-8 text-muted-foreground">
            Start with synthetic records. Choose the setup that fits where you want to review a change.
          </p>
        </div>
        <DocsSearch />
      </header>
      <div id="local" className="mt-10 grid gap-7 rounded-lg bg-accent p-6 sm:p-8 md:grid-cols-3">
        {[
          ["In a browser", "Walk through a patient chart and review a measurement.", "/demo", "Open demo"],
          ["In an MCP client", "Load four synthetic charts in memory. No server account needed.", "/docs/mcp", "Connect a client"],
          ["In Grok Bot", "Use the separate Work service. Requires self-hosting or pilot access.", "/docs/grok-bot", "Read setup guide"],
        ].map(([title, detail, href, label]) => (
          <div key={href} className="flex flex-col items-start">
            <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
            <p className="mt-2 mb-4 max-w-xs grow text-sm leading-6 text-muted-foreground">{detail}</p>
            <Link href={href} className="text-link">{label} <ArrowRight className="size-4" /></Link>
          </div>
        ))}
      </div>
      {docsGroups.map((group) => (
        <section key={group} className="mt-14 grid gap-4 border-t pt-7 md:grid-cols-[1fr_2fr]">
          <h2 className="font-serif text-3xl tracking-tight">{group}</h2>
          <ul className="divide-y">
            {getDocsByGroup(group).map((doc) => (
              <li key={doc.slug} className="py-5 first:pt-0">
                <Link href={getDocHref(doc)} className="group flex items-center justify-between gap-6">
                  <div>
                    <h3 className="font-semibold group-hover:text-primary">{doc.title}</h3>
                    <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{doc.description}</p>
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-primary" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
