"use client";

import { useState } from "react";
import { ArrowRight, Check, RotateCcw, X } from "lucide-react";
import { Button } from "./ui/button";

// The reviewer follows the two decisions in the recording. Only the displayed
// snapshot changes. The browser never sends a proposal or connects to FHIR.
export function ApprovalReplay({
  before,
  approved,
  canceled,
  measurement,
}: {
  before: number;
  approved: number;
  canceled: number;
  measurement: string;
}) {
  const [stage, setStage] = useState<"first" | "repeat" | "done">("first");
  const done = stage === "done";
  const first = stage === "first";
  const count = first ? before : done ? canceled : approved;

  return (
    <div className="rounded-xl border bg-card shadow-[0_5px_18px_#12183708]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-4 text-sm sm:px-7">
        <span className="font-semibold">Maria Garcia</span>
        <span className="text-muted-foreground">Synthetic chart</span>
      </div>
      <div className="px-5 py-6 sm:px-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-lg">Heart rate</span>
          <span className="text-2xl font-semibold tracking-tight">{measurement}</span>
        </div>
        <div role="status" aria-atomic="true" className="mt-3 text-sm leading-6 text-muted-foreground">
          <p className="min-h-12">
            {first
              ? "The assistant proposes a new measurement. Nothing has been added yet."
              : done
                ? "The reviewer declined the duplicate. A final check confirms the same set of records."
                : "One measurement was saved. The assistant proposes the same reading again."}
          </p>
          <p className="my-5 flex flex-wrap items-center justify-between gap-2 rounded-md bg-muted/65 px-3 py-2.5 font-medium text-foreground">
            Observations in FHIR
            <span className="flex items-center gap-2 font-mono font-semibold tabular-nums">
              {!first && <>{done ? approved : before}<ArrowRight className="size-3.5" aria-label="to" /></>}
              {count}
            </span>
          </p>
        </div>
        <Button
          variant={first ? "default" : "outline"}
          className="w-full gap-2"
          onClick={() => setStage(first ? "repeat" : done ? "first" : "done")}
        >
          {first ? <Check className="size-4" /> : done ? <RotateCcw className="size-4" /> : <X className="size-4" />}
          {first ? "Replay approval" : done ? "Start over" : "Replay cancellation"}
        </Button>
      </div>
    </div>
  );
}
