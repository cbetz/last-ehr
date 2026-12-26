export interface ProductFaqItem {
  q: string;
  a: string;
}

/**
 * Plain-text answers shared by the homepage FAQ, FAQPage JSON-LD, llms.txt,
 * and the README. Keep the wording free of clinical, safety, and compliance
 * claims.
 */
export const productFaq: ProductFaqItem[] = [
  {
    q: "How do I try Last with Claude Code or Cursor?",
    a: "Run npx -y @lastehr/mcp init --demo --client claude-code or replace claude-code with cursor. Follow the printed instructions to connect the client. It supplies the model. Last supplies four synthetic charts in memory.",
  },
  {
    q: "Can Last write to Epic?",
    a: "Only in the public Epic FHIR sandbox with the experimental adapter enabled. An approved test measurement stays on that shared sandbox because it does not support deletion. Last has no production Epic integration.",
  },
  {
    q: "Who approves a chart change?",
    a: "In the web app, you review each proposal and choose whether to save it. The MCP server relies on a compatible client to ask for your decision. Canceling keeps the entry off the chart. The backend can still reject an approved change. The separate Work pilot requires a signed-in reviewer.",
  },
  {
    q: "Can I use real patient records?",
    a: "Use synthetic records only. The public demo and local walkthrough use invented patients. If you connect an external model, it can receive chart context before you review a proposed change.",
  },
];
