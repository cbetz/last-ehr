"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useMedplumContext, useMedplumProfile } from "@medplum/react-hooks";

import { DemoHeader } from "@/components/demo/demo-header";
import { DemoGate } from "@/components/demo/demo-gate";
import { DemoChat } from "@/components/demo/demo-chat";
import { DemoQuickstart } from "@/components/demo/demo-quickstart";
import { DismissibleNotice } from "@/components/demo/dismissible-notice";
import { IconSpinner } from "@/components/ui/icons";

// Quickstart mode skips the Google-OAuth sign-in gate and starts the demo from
// a server-side Medplum client credential. For local / self-host evaluation.
const quickstart = process.env.NEXT_PUBLIC_QUICKSTART === "true";
const scriptedDemo = process.env.NEXT_PUBLIC_SCRIPTED_DEMO === "true";

export default function DemoPage() {
  const { loading } = useMedplumContext();
  const profile = useMedplumProfile();
  // A SMART App Launch session is server-side (HttpOnly cookie), invisible to
  // the browser MedplumClient, so profile stays null. The launch callback sets
  // a readable marker cookie; when present, skip the sign-in gate.
  const [smartSession, setSmartSession] = useState(false);
  useEffect(() => {
    setSmartSession(document.cookie.includes("smart_session=1"));
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <DemoHeader />
      <DismissibleNotice
        storageKey="lastehr-demo-synthetic-dismissed"
        className="border-b bg-accent/60 px-10 py-3 text-center text-sm"
      >
        <p>
          <strong>Use synthetic data only.</strong> Never enter real patient information.{" "}
          {scriptedDemo && "Scripted demo. No external model. "}
          <Link className="underline underline-offset-4" href="/approval-gated-writes">How approvals work</Link>
        </p>
      </DismissibleNotice>
      {smartSession ? (
        <main className="flex-1">
          <DemoChat />
        </main>
      ) : quickstart ? (
        <main className="flex flex-1 flex-col">
          <DemoQuickstart />
        </main>
      ) : loading ? (
        <div className="flex flex-1 items-center justify-center py-24 text-muted-foreground">
          <IconSpinner />
          <span className="ml-2" role="status">
            Loading…
          </span>
        </div>
      ) : profile ? (
        <main className="flex-1">
          <DemoChat />
        </main>
      ) : (
        <main className="flex flex-1 flex-col">
          <DemoGate />
        </main>
      )}
    </div>
  );
}
