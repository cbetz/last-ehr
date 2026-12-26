"use client";

import type {
  GoogleCredentialResponse,
  LoginAuthenticationResponse,
  MedplumClient,
} from "@medplum/core";
import { useMedplum } from "@medplum/react-hooks";
import Script from "next/script";
import { useRef, useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

declare const google: {
  accounts: {
    id: {
      initialize(options: {
        client_id: string;
        callback: (response: GoogleCredentialResponse) => void;
      }): void;
      renderButton(parent: HTMLElement, options: Record<string, never>): void;
    };
  };
};

// An external identity provider can return a redirect instead of a code.
// Only the PKCE challenge and login context belong in its state.
export async function signInWithGoogle(
  medplum: Pick<
    MedplumClient,
    "startGoogleLogin" | "ensureCodeChallenge" | "processCode"
  >,
  googleClientId: string,
  googleCredential: string,
) {
  const response: LoginAuthenticationResponse & {
    authorizeUrl?: string;
    domain?: string;
  } = await medplum.startGoogleLogin({ googleClientId, googleCredential });

  if (response.authorizeUrl) {
    const url = new URL(response.authorizeUrl);
    url.searchParams.set(
      "state",
      JSON.stringify({
        ...(await medplum.ensureCodeChallenge({ googleClientId })),
        domain: response.domain,
      }),
    );
    window.location.assign(url.toString());
    return;
  }

  if (!response.code) {
    throw new Error("Medplum requires another sign-in step.");
  }
  await medplum.processCode(response.code);
}

export function GoogleSignIn({ googleClientId }: { googleClientId: string }) {
  const medplum = useMedplum();
  const button = useRef<HTMLDivElement>(null);
  const rendered = useRef(false);
  const [failed, setFailed] = useState(false);

  async function handleCredential({ credential }: GoogleCredentialResponse) {
    setFailed(false);
    try {
      await signInWithGoogle(medplum, googleClientId, credential);
    } catch {
      setFailed(true);
    }
  }

  // A remount can join an in-flight load (onLoad) or reuse a cached script
  // (onReady). On first load both callbacks run for the same button.
  function showButton() {
    if (!button.current || rendered.current) return;
    const sdk = typeof google === "undefined" ? undefined : google?.accounts?.id;
    if (!sdk) {
      setFailed(true);
      return;
    }
    try {
      sdk.initialize({ client_id: googleClientId, callback: handleCredential });
      sdk.renderButton(button.current, {});
      rendered.current = true;
    } catch {
      setFailed(true);
    }
  }

  return (
    <>
      <Script
        src="https://accounts.google.com/gsi/client"
        onLoad={showButton}
        onReady={showButton}
        onError={() => setFailed(true)}
      />
      {failed && (
        <Alert variant="destructive">
          <AlertTitle>Sign-in failed</AlertTitle>
          <AlertDescription>
            Check your Medplum account and try again.
          </AlertDescription>
        </Alert>
      )}
      <div ref={button} className="flex justify-center py-8" />
    </>
  );
}
