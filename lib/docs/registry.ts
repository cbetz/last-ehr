export const DOCS_REPOSITORY_URL = "https://github.com/cbetz/last-ehr";

export type DocsGroup =
  | "Evaluate"
  | "Understand"
  | "Build & integrate"
  | "Operate & maintain";

export type DocsRegistryEntry = {
  slug: string;
  file: string;
  title: string;
  description: string;
  group: DocsGroup;
  order: number;
  audience: string;
  lastModified: string;
  keywords: readonly string[];
};

export type DocsSearchEntry = Pick<
  DocsRegistryEntry,
  "slug" | "title" | "description" | "audience" | "keywords"
> & {
  headings: readonly string[];
  content: string;
};

export const docsRegistry: readonly DocsRegistryEntry[] = [
  {
    slug: "quickstart",
    file: "docs/quickstart.md",
    title: "Quickstart",
    description: "Try the in-memory demo, run a local HAPI server or connect a Medplum test project.",
    group: "Evaluate",
    order: 10,
    audience: "Evaluators and first-time builders",
    lastModified: "2026-12-25",
    keywords: ["local", "HAPI", "Medplum", "setup", "Docker"],
  },
  {
    slug: "support",
    file: "docs/support.md",
    title: "Supported configurations",
    description: "Check which combinations of backend, authentication and demo mode work together.",
    group: "Evaluate",
    order: 20,
    audience: "Technical evaluators and architecture owners",
    lastModified: "2026-10-09",
    keywords: ["support", "Medplum", "HAPI", "compatibility", "status"],
  },
  {
    slug: "architecture",
    file: "docs/architecture.md",
    title: "Architecture",
    description: "Follow a request from the chat window to the model and FHIR server.",
    group: "Understand",
    order: 10,
    audience: "Developers reviewing the implementation",
    lastModified: "2026-12-25",
    keywords: ["architecture", "FHIR", "tools", "backend", "data boundary"],
  },
  {
    slug: "approval-gates",
    file: "docs/approval-gates.md",
    title: "Approval-Gated Writes",
    description: "See what a reviewer can approve and what the server checks before a write.",
    group: "Understand",
    order: 20,
    audience: "Clinical, product, and security reviewers",
    lastModified: "2026-10-09",
    keywords: ["approval", "writes", "human review", "safety", "Observation"],
  },
  {
    slug: "agent-write-protocol",
    file: "docs/agent-write-protocol.md",
    title: "Approval-Gated Agent Writes on FHIR",
    description: "Implement the draft protocol for reviewing a proposed FHIR write.",
    group: "Understand",
    order: 25,
    audience: "Implementers, standards folks, and safety reviewers",
    lastModified: "2026-07-19",
    keywords: ["protocol", "spec", "approval", "agent", "MCP", "CDS Hooks", "Provenance", "AIAST"],
  },
  {
    slug: "threat-model",
    file: "docs/threat-model.md",
    title: "Threat Model",
    description: "Review where the system trusts clients, model providers and FHIR servers.",
    group: "Understand",
    order: 30,
    audience: "Security and privacy reviewers",
    lastModified: "2026-10-09",
    keywords: ["threat model", "security", "privacy", "PHI", "boundaries"],
  },
  {
    slug: "adapters",
    file: "docs/adapters.md",
    title: "Backend Adapters",
    description: "Add a FHIR backend and run the shared contract tests.",
    group: "Build & integrate",
    order: 10,
    audience: "Backend contributors and integration teams",
    lastModified: "2026-07-25",
    keywords: ["adapter", "Aidbox", "Firely", "Oystehr", "contract"],
  },
  {
    slug: "epic-cerner",
    file: "docs/adapters/epic-cerner.md",
    title: "Epic and Oracle Health sandboxes",
    description: "Test a measurement in a vendor sandbox and see which writes persist.",
    group: "Build & integrate",
    order: 15,
    audience: "Backend contributors",
    lastModified: "2026-12-25",
    keywords: [
      "Epic",
      "Oracle Health",
      "Cerner",
      "sandbox",
      "SMART",
      "dry-run",
      "experimental",
    ],
  },
  {
    slug: "mcp",
    file: "docs/mcp.md",
    title: "FHIR MCP Server",
    description: "Connect Claude Code or Cursor. Start with in-memory charts or bring a test FHIR server.",
    group: "Build & integrate",
    order: 20,
    audience: "Agent and MCP builders",
    lastModified: "2026-12-25",
    keywords: ["FHIR MCP server", "Claude Code", "Cursor", "Medplum", "read only", "approval"],
  },
  {
    slug: "remote-mcp",
    file: "docs/remote-mcp.md",
    title: "Remote FHIR MCP: HTTP and OAuth",
    description: "Set up HTTP and OAuth, then check how Last maps each caller to a FHIR credential.",
    group: "Build & integrate",
    order: 25,
    audience: "MCP operators and security reviewers",
    lastModified: "2026-10-23",
    keywords: ["FHIR MCP", "remote MCP", "HTTP", "OAuth", "Medplum", "token exchange"],
  },
  {
    slug: "assistant-work",
    file: "docs/assistant-work.md",
    title: "Assistant Work Lab",
    description: "Draft a follow-up locally and approve it as a separate reviewer.",
    group: "Build & integrate",
    order: 27,
    audience: "Assistant integrators and workflow evaluators",
    lastModified: "2026-10-23",
    keywords: ["assistant", "work", "durable", "review", "Task", "synthetic"],
  },
  {
    slug: "work-mcp",
    file: "docs/work-mcp.md",
    title: "Work MCP Connector",
    description: "Submit a draft from an assistant, disconnect and return for a receipt.",
    group: "Build & integrate",
    order: 28,
    audience: "MCP client builders and assistant workflow evaluators",
    lastModified: "2026-10-23",
    keywords: ["MCP", "assistant", "work", "durable", "review", "synthetic", "Task"],
  },
  {
    slug: "grok-bot",
    file: "docs/grok-bot.md",
    title: "Grok Bot with Last EHR",
    description: "Connect Grok Bot to your own Work service or the private synthetic pilot.",
    group: "Build & integrate",
    order: 29,
    audience: "Grok Bot users, assistant integrators, and synthetic-demo operators",
    lastModified: "2026-10-25",
    keywords: ["Grok Bot", "Last EHR", "assistant", "MCP", "OAuth", "synthetic", "human review", "Task"],
  },
  {
    slug: "hosted-work",
    file: "docs/hosted-work.md",
    title: "Hosted Synthetic Work",
    description: "Host the Work service with separate sign-ins for assistants and reviewers.",
    group: "Operate & maintain",
    order: 26,
    audience: "Synthetic pilot operators and external assistant integrators",
    lastModified: "2026-10-25",
    keywords: ["Work", "MCP", "Grok", "OAuth", "OIDC", "synthetic", "Docker"],
  },
  {
    slug: "ovh-work",
    file: "docs/ovh-work.md",
    title: "OVHcloud Work Pilot",
    description: "Run the synthetic pilot on OVHcloud with Auth0, HTTPS and private FHIR storage.",
    group: "Operate & maintain",
    order: 27,
    audience: "Synthetic pilot operators",
    lastModified: "2026-10-24",
    keywords: ["OVHcloud", "Work", "Auth0", "OIDC", "MCP", "Docker", "synthetic"],
  },
  {
    slug: "evals",
    file: "docs/evals.md",
    title: "FHIR Agent Safety Eval",
    description: "Verify the approval, denial and cleanup paths against a disposable FHIR store.",
    group: "Build & integrate",
    order: 30,
    audience: "Adapter contributors and technical evaluators",
    lastModified: "2026-10-09",
    keywords: ["eval", "safety", "approval", "synthetic", "HAPI", "adapter"],
  },
  {
    slug: "fhir-coverage",
    file: "docs/fhir-coverage.md",
    title: "FHIR Coverage",
    description: "Check which records the assistant can read and how it reports missing data.",
    group: "Evaluate",
    order: 30,
    audience: "Technical evaluators and FHIR implementers",
    lastModified: "2026-12-25",
    keywords: ["coverage", "US Core", "FHIR", "operations", "search", "scope"],
  },
  {
    slug: "conformance",
    file: "docs/conformance.md",
    title: "Protocol Conformance Suite",
    description: "Test a write protocol implementation with a scripted reviewer and independent FHIR reads.",
    group: "Build & integrate",
    order: 35,
    audience: "Protocol implementers and safety reviewers",
    lastModified: "2026-07-20",
    keywords: ["conformance", "protocol", "MCP", "approval", "AIAST", "suite"],
  },
  {
    slug: "deployment",
    file: "docs/deployment.md",
    title: "Deployment",
    description: "Configure the environment, rate limits and Docker for a public demo.",
    group: "Operate & maintain",
    order: 10,
    audience: "Operators and platform teams",
    lastModified: "2026-07-17",
    keywords: ["deployment", "Docker", "environment", "rate limit", "PHI"],
  },
  {
    slug: "hipaa-deployment",
    file: "docs/hipaa-deployment.md",
    title: "HIPAA Deployment Groundwork",
    description: "Map where patient data could travel and what remains to check before a clinical pilot.",
    group: "Operate & maintain",
    order: 15,
    audience: "Deployment owners, security reviewers, and privacy counsel",
    lastModified: "2026-10-23",
    keywords: ["HIPAA", "BAA", "PHI", "data flow", "deployment", "privacy"],
  },
  {
    slug: "metrics",
    file: "docs/metrics.md",
    title: "Adoption Metrics",
    description: "Measure demo usage without collecting chart content.",
    group: "Operate & maintain",
    order: 20,
    audience: "Maintainers and growth teams",
    lastModified: "2026-10-22",
    keywords: ["metrics", "analytics", "privacy", "adoption", "PostHog"],
  },
] as const;

export const docsGroups: readonly DocsGroup[] = [
  "Evaluate",
  "Understand",
  "Build & integrate",
  "Operate & maintain",
];

export type DocsHeading = {
  id: string;
  text: string;
  level: 2 | 3;
};

export function getDoc(slug: string): DocsRegistryEntry | undefined {
  return docsRegistry.find((doc) => doc.slug === slug);
}

export function getDocsByGroup(group: DocsGroup): DocsRegistryEntry[] {
  return docsRegistry
    .filter((doc) => doc.group === group)
    .sort((a, b) => a.order - b.order);
}

export function getSourceHref(doc: DocsRegistryEntry): string {
  return `${DOCS_REPOSITORY_URL}/blob/main/${doc.file}`;
}

export function getDocHref(doc: Pick<DocsRegistryEntry, "slug">): string {
  return `/docs/${doc.slug}`;
}

export function getPreviousAndNextDoc(doc: DocsRegistryEntry): {
  previous?: DocsRegistryEntry;
  next?: DocsRegistryEntry;
} {
  const index = docsRegistry.findIndex((entry) => entry.slug === doc.slug);
  return {
    previous: docsRegistry[index - 1],
    next: docsRegistry[index + 1],
  };
}

export function extractHeadings(markdown: string): DocsHeading[] {
  const nextHeadingId = createHeadingIdGenerator();
  const headings: DocsHeading[] = [];
  let inCodeFence = false;

  for (const line of markdown.split(/\r?\n/)) {
    if (/^(```|~~~)/.test(line)) {
      inCodeFence = !inCodeFence;
      continue;
    }

    if (inCodeFence) {
      continue;
    }

    const match = line.match(/^(#{2,3})\s+(.+?)\s*#*\s*$/);
    if (!match) {
      continue;
    }

    const level = match[1].length as 2 | 3;
    const text = stripMarkdown(match[2]);
    headings.push({
      level,
      text,
      id: nextHeadingId(text),
    });
  }

  return headings;
}

export function slugifyHeading(value: string): string {
  return stripMarkdown(value)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function createHeadingIdGenerator(): (value: string) => string {
  const seen = new Map<string, number>();

  return (value: string) => {
    const baseId = slugifyHeading(value);
    const count = seen.get(baseId) ?? 0;
    seen.set(baseId, count + 1);
    return count === 0 ? baseId : `${baseId}-${count}`;
  };
}

export function stripMarkdown(value: string): string {
  return value
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/[\*_~]/g, "")
    .trim();
}
