"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createAuthClient } from "better-auth/react";

const authClient=createAuthClient();

/**
 * Local account summary only. User data is read from the authenticated
 * Better Auth session; no profile edits, tokens, API keys, or extra storage.
 */
export default function DotLocalProfile() {
  const {data:session,isPending}=authClient.useSession();
  const router=useRouter();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");

  async function signOut() {
    setBusy(true);
    setError("");
    try {
      const result=await authClient.signOut();
      if(result.error){
        setError("Could not sign out. Please try again.");
        return;
      }
      router.replace("/sign-in");
      router.refresh();
    }catch{
      setError("Could not sign out. Please try again.");
    }finally{
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-lg rounded-2xl border border-white/10 bg-[#132238] p-6 text-slate-100 shadow-xl sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">DOT AI · Local account</p>
      <h1 className="mt-2 text-2xl font-semibold text-white">My profile</h1>
      {isPending ? (
        <p role="status" className="mt-6 text-sm text-slate-300">Loading your account…</p>
      ) : !session?.user ? (
        <div className="mt-6 space-y-4">
          <p className="text-sm text-slate-300">You are not signed in.</p>
          <Link href="/sign-in" className="inline-block rounded-lg bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-[#06202a]">Sign in with Google</Link>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          <dl className="space-y-4">
            <div>
              <dt className="text-xs text-slate-400">Name</dt>
              <dd className="mt-1 break-words text-base font-medium">{session.user.name || "DOT learner"}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Email</dt>
              <dd className="mt-1 break-all text-sm">{session.user.email}</dd>
            </div>
          </dl>
          <p className="border-t border-white/10 pt-4 text-xs leading-5 text-slate-400">
            This local test shows your Google account details. Personal settings,
            saved lessons and Gemini API-key connections are not enabled yet.
          </p>
          <button type="button" disabled={busy} onClick={signOut}
            className="rounded-lg border border-white/20 px-4 py-2 text-sm hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300 disabled:opacity-50">
            {busy?"Signing out…":"Sign out"}
          </button>
          {error&&<p role="alert" className="text-sm text-rose-300">{error}</p>}
        </div>
      )}
      <div className="mt-6">
        <Link href="/explore" className="text-sm text-cyan-300 underline underline-offset-4">
          Return to Explore
        </Link>
      </div>
    </section>
  );
}
