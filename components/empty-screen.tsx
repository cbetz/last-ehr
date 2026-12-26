import Link from "next/link";

import { Button } from "@/components/ui/button";
import { IconArrowRight } from "@/components/ui/icons";
import { track } from "@/lib/analytics";
import type { DemoBackend } from "@/lib/fhir/demo-backends";

// A write leads so first-time visitors reach the approval gate (the thing
// this demo exists to show) on their first click.
const exampleMessages = [
  {
    heading: "Record a vital (with approval)",
    message: "Record a heart rate of 72 bpm for Maria Garcia",
  },
  {
    heading: "Find a patient",
    message: "Find patients named Smith",
  },
  {
    heading: "Review a chart",
    message: "Show me Maria Garcia's chart",
  },
  {
    heading: "Add a note (with approval)",
    message:
      "Add a note to Maria Garcia's chart that she reports feeling well with no complaints",
  },
  {
    heading: "Create a follow-up task (with approval)",
    message:
      "Create a task on Maria Garcia's chart to call her about lab results next week",
  },
];

const scriptedExampleMessages = [
  {
    heading: "Review the proposal",
    message: "Run the local scripted approval demo",
  },
];

export function EmptyScreen({
  submitMessage,
  scriptedDemo = false,
  backendPicker,
}: {
  submitMessage: (message: string) => void;
  scriptedDemo?: boolean;
  backendPicker?: {
    backends: DemoBackend[];
    value: string;
    onPick: (id: string) => void;
  };
}) {
  const messages = scriptedDemo ? scriptedExampleMessages : exampleMessages;

  return (
    <div className="mx-auto max-w-2xl px-4">
      <div className="mb-4 rounded-lg border bg-background p-6 sm:p-8">
        <div className="space-y-2">
          <h1 className="font-serif text-3xl tracking-tight">
            {scriptedDemo ? "Review Maria’s heart rate" : "Try a synthetic chart"}
          </h1>
          <p className="leading-normal text-muted-foreground">
            {scriptedDemo
              ? "Every message proposes the same reading of 72 bpm for Maria Garcia. You can approve or decline it."
              : "Ask about a patient or draft a chart entry. Review the proposal before you save it."}
          </p>
        </div>

        {backendPicker && (
          <div className="mt-6 rounded-md border bg-muted/40 p-3">
            <div className="text-sm font-medium">Pick the EHR under the hood</div>
            <p className="mt-1 text-sm leading-normal text-muted-foreground">
              The same agent, tools, and approval gate run against whichever
              FHIR backend you choose. Switching later starts a new
              conversation.
            </p>
            <div
              className="mt-3 flex flex-wrap gap-2"
              role="group"
              aria-label="Demo backend"
            >
              {backendPicker.backends.map((b) => {
                const selected = backendPicker.value === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => backendPicker.onPick(b.id)}
                    className={`rounded-md border px-3 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      selected
                        ? "border-foreground bg-background font-medium"
                        : "bg-background text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {b.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="mb-5 mt-4 flex flex-col items-start space-y-2">
          {messages.map((message, index) => (
            <Button
              key={index}
              variant="link"
              className="h-auto max-w-full justify-start whitespace-normal p-0 text-left text-base"
              onClick={async () => {
                track("demo_starter_clicked", { heading: message.heading });
                submitMessage(message.message);
              }}
            >
              <IconArrowRight className="mr-2 shrink-0 text-muted-foreground" />
              {message.heading}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-2 border-t pt-4 text-sm text-muted-foreground">
          <Link
            href="/docs"
            className="font-medium text-foreground underline underline-offset-4"
          >
            Run it locally
          </Link>
          <Link
            href="/chat-with-fhir-data"
            className="font-medium text-foreground underline underline-offset-4"
          >
            How chart reads work
          </Link>
          <Link
            href="https://github.com/cbetz/last-ehr"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-foreground underline underline-offset-4"
          >
            View source
          </Link>
        </div>
      </div>
    </div>
  );
}
