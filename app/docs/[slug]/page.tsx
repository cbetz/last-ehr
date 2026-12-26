import type { Metadata } from "next";

import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, ChevronRight, FileText, Rocket } from "lucide-react";

import { DocsNavigation } from "@/components/docs/docs-navigation";
import { DocsSearch } from "@/components/docs/docs-search";
import { DocsSidebar } from "@/components/docs/docs-sidebar";
import { DocsToc } from "@/components/docs/docs-toc";
import { MarkdownContent } from "@/components/docs/markdown-content";
import { buttonVariants } from "@/components/ui/button";
import {
  getDocMarkdown,
  getMarkdownBody,
} from "@/lib/docs/content";
import {
  docsRegistry,
  extractHeadings,
  getDoc,
  getSourceHref,
} from "@/lib/docs/registry";

type DocsPageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return docsRegistry.map((doc) => ({ slug: doc.slug }));
}

export async function generateMetadata({ params }: DocsPageProps): Promise<Metadata> {
  const { slug } = await params;
  const doc = getDoc(slug);

  if (!doc) {
    return {};
  }

  return pageMetadata({
    title: doc.title,
    description: doc.description,
    keywords: [...doc.keywords],
    path: `/docs/${doc.slug}`,
    cardTitle: `${doc.title} | Last EHR Docs`,
  });
}

export default async function DocsArticlePage({ params }: DocsPageProps) {
  const { slug } = await params;
  const doc = getDoc(slug);

  if (!doc) {
    notFound();
  }

  const markdown = await getDocMarkdown(doc);
  const headings = extractHeadings(markdown);
  const body = getMarkdownBody(markdown);
  const articleUrl = `https://www.lastehr.com/docs/${doc.slug}`;
  const updatedLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(doc.lastModified));
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TechArticle",
        "@id": `${articleUrl}#article`,
        headline: doc.title,
        description: doc.description,
        url: articleUrl,
        mainEntityOfPage: articleUrl,
        dateModified: doc.lastModified,
        publisher: { "@id": "https://www.lastehr.com/#organization" },
        isPartOf: { "@id": "https://www.lastehr.com/#website" },
        inLanguage: "en-US",
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${articleUrl}#breadcrumbs`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://www.lastehr.com" },
          { "@type": "ListItem", position: 2, name: "Docs", item: "https://www.lastehr.com/docs" },
          { "@type": "ListItem", position: 3, name: doc.title, item: articleUrl },
        ],
      },
    ],
  };
  const localAction =
    doc.slug === "grok-bot"
      ? {
          href: "/docs/hosted-work",
          label: "Deploy Work",
        }
      : doc.slug === "evals"
      ? {
          href: "/docs/evals#run-the-reference-evaluation",
          label: "Run Safety Eval",
        }
      : doc.slug === "mcp"
        ? {
            href: "/docs/mcp#zero-credential-local-lab-checkout-only",
            label: "Open Local Lab",
          }
        : {
            href: "/docs/quickstart#zero-key-local-synthetic-demo-with-hapi-fhir",
            label: "Run locally",
          };

  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <section className="border-b">
        <div className="container py-7 sm:py-12">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <li><Link href="/" className="transition-colors hover:text-foreground">Home</Link></li>
              <li aria-hidden="true"><ChevronRight className="h-3.5 w-3.5" /></li>
              <li><Link href="/docs" className="transition-colors hover:text-foreground">Docs</Link></li>
              <li aria-hidden="true"><ChevronRight className="h-3.5 w-3.5" /></li>
              <li aria-current="page">{doc.title}</li>
            </ol>
          </nav>
          <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-end">
            <div className="max-w-3xl">
              <p className="section-kicker">
                {doc.group}
              </p>
              <h1 className="display-title mt-5">
                {doc.title}
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-8 text-muted-foreground">
                {doc.description}
              </p>
              <p className="mt-4 text-xs leading-6 text-muted-foreground">
                Maintained by{" "}
                <a href="https://github.com/cbetz" className="underline underline-offset-4" target="_blank" rel="noopener noreferrer">
                  Chris Betz
                </a>
                {" · Updated "}<time dateTime={doc.lastModified}>{updatedLabel}</time>
              </p>
            </div>
            <div className="flex flex-wrap gap-3 lg:justify-end">
              <Link
                href={localAction.href}
                className={buttonVariants({
                  variant: "outline",
                  size: "sm",
                  className: "rounded-sm",
                })}
              >
                <Rocket className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
                {localAction.label}
              </Link>
              <Link
                href={getSourceHref(doc)}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({
                  variant: "ghost",
                  size: "sm",
                  className: "rounded-sm",
                })}
              >
                <FileText className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
                Source
                <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="mt-5 max-w-xl">
            <DocsSearch />
          </div>

          <div className="mt-5 grid gap-3 lg:hidden">
            <details className="border border-border bg-card p-4">
              <summary className="cursor-pointer text-sm font-semibold text-foreground">
                Browse documentation
              </summary>
              <div className="mt-5">
                <DocsSidebar activeSlug={doc.slug} label="Mobile documentation navigation" />
              </div>
            </details>
            <details className="border border-border bg-card p-4">
              <summary className="cursor-pointer text-sm font-semibold text-foreground">
                On this page
              </summary>
              <div className="mt-5">
                <DocsToc headings={headings} label="Mobile table of contents" />
              </div>
            </details>
          </div>
        </div>
      </section>

      <div className="container grid gap-10 py-10 lg:grid-cols-[13rem_minmax(0,46rem)] lg:justify-center lg:py-14 xl:grid-cols-[13rem_minmax(0,46rem)_12rem] xl:gap-12">
        <aside className="hidden lg:block">
          <div className="sticky top-28">
            <DocsSidebar activeSlug={doc.slug} />
          </div>
        </aside>

        <article className="min-w-0">
          <MarkdownContent markdown={body} doc={doc} />
          <DocsNavigation doc={doc} />
        </article>

        <aside className="hidden xl:block">
          <div className="sticky top-28">
            <DocsToc headings={headings} />
          </div>
        </aside>
      </div>
    </main>
  );
}
