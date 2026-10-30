"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createAuthClient } from "better-auth/react";

const authClient = createAuthClient();

/** Small opt-in auth screen; never asks the student for a Google password. */
export default function DotGoogleSignInPanel() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");

  async function signIn() {
    setError("");
    setBusy(true);
    try {
      const result=await authClient.signIn.social({
        provider:"google",
        callbackURL:"/explore",
      });
      if(result.error) setError("Google sign-in could not be started. Please try again.");
    } catch {
      setError("Google sign-in is temporarily unavailable.");
    } finally {
      setBusy(false);
    }
  }
  async function signOut() {
    setError("");
    setBusy(true);
    try {
      const result=await authClient.signOut();
      if(result.error) setError("Sign-out could not be completed. Please try again.");
      else {
        router.replace("/sign-in");
        router.refresh();
      }
    } catch {
      setError("Sign-out is temporarily unavailable.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-8 text-neutral-900 shadow-sm">
      <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-neutral-500">DOT AI · Private local test</p>
      <h1 className="mb-3 text-2xl font-semibold">Your visual learning space</h1>
      <p className="mb-6 text-sm leading-relaxed text-neutral-600">
        Sign in with your Google test account. Explore Mode stays available
        without signing in. Gemini connections are not enabled yet.
      </p>
      {isPending ? (
        <p className="text-sm text-neutral-500">Checking your session…</p>
      ) : session?.user ? (
        <div className="space-y-4">
          <p className="text-sm text-neutral-700">
            Signed in as <strong>{session.user.name || "DOT learner"}</strong>
          </p>
          <div className="flex flex-wrap gap-3">
            <a href="/explore" className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white">
              Continue exploring
            </a>
            <button type="button" onClick={signOut} disabled={busy}
              className="rounded-lg border border-neutral-300 px-4 py-2 text-sm disabled:opacity-50">
              Sign out
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={signIn} disabled={busy}
          className="w-full rounded-lg bg-neutral-900 px-4 py-3 text-sm font-medium text-white disabled:opacity-50">
          {busy ? "Connecting…" : "Sign in with Google"}
        </button>
      )}
      {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
      <a href="/explore" className="mt-6 inline-block text-sm text-neutral-600 underline">
        Continue without signing in
      </a>
    </section>
  );
}
