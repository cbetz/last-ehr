import type { BaseLoginRequest } from "@medplum/core";
import { afterEach, describe, expect, it, vi } from "vitest";

import { signInWithGoogle } from "./google-sign-in";

function client(response: object) {
  return {
    startGoogleLogin: vi.fn().mockResolvedValue(response),
    async ensureCodeChallenge<T extends BaseLoginRequest>(input: T) {
      return { ...input, codeChallenge: "challenge", codeChallengeMethod: "S256" };
    },
    processCode: vi.fn(),
  };
}

afterEach(() => vi.unstubAllGlobals());

describe("Medplum Google sign-in", () => {
  it("exchanges the returned login code for a session", async () => {
    const medplum = client({ code: "login-code" });
    await signInWithGoogle(medplum, "client", "credential");
    expect(medplum.startGoogleLogin).toHaveBeenCalledWith({
      googleClientId: "client",
      googleCredential: "credential",
    });
    expect(medplum.processCode).toHaveBeenCalledWith("login-code");
  });

  it("keeps the Google credential out of external authorization redirects", async () => {
    const assign = vi.fn();
    vi.stubGlobal("window", { location: { assign } });
    const medplum = client({
      authorizeUrl: "https://example.com/authorize?scope=openid",
      domain: "example.com",
    });
    await signInWithGoogle(medplum, "client", "credential");
    const url = new URL(assign.mock.calls[0][0]);
    expect(url.searchParams.get("scope")).toBe("openid");
    expect(JSON.parse(url.searchParams.get("state")!)).toEqual({
      googleClientId: "client",
      codeChallenge: "challenge",
      codeChallengeMethod: "S256",
      domain: "example.com",
    });
    expect(url.href).not.toContain("credential");
    expect(medplum.processCode).not.toHaveBeenCalled();
  });

  it("does not create a session when the server asks for another step", async () => {
    const medplum = client({ mfaRequired: true });
    await expect(signInWithGoogle(medplum, "client", "credential")).rejects.toThrow(
      "another sign-in step",
    );
    expect(medplum.processCode).not.toHaveBeenCalled();
  });
});
