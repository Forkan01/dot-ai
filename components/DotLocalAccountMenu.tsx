"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createAuthClient } from "better-auth/react";

const authClient = createAuthClient();

function initials(name:string):string {
  const words=name.trim().split(/\s+/).filter(Boolean);
  if(words.length===0)return "●";
  return (words.length===1 ? words[0].slice(0,2) : words[0][0]+words[words.length-1][0])
    .toLocaleUpperCase().slice(0,2);
}

/**
 * Lightweight account menu for local Google test users.
 * Render only after the server-validated availability gate enables it.
 * Session identity comes from Better Auth's verified /get-session route.
 * No tokens, Google credentials, Neon connection strings, or API keys
 * are read from browser storage or exposed by this component.
 */
export default function DotLocalAccountMenu() {
  const { data:session, isPending }=authClient.useSession();
  const router=useRouter();
  const [open,setOpen]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const root=useRef<HTMLDivElement>(null);

  useEffect(()=>{
    if(!open)return;
    const closeOutside=(event:PointerEvent)=>{
      if(event.target instanceof Node && !root.current?.contains(event.target))setOpen(false);
    };
    const closeEscape=(event:KeyboardEvent)=>{
      if(event.key==="Escape")setOpen(false);
    };
    document.addEventListener("pointerdown",closeOutside);
    document.addEventListener("keydown",closeEscape);
    return ()=>{
      document.removeEventListener("pointerdown",closeOutside);
      document.removeEventListener("keydown",closeEscape);
    };
  },[open]);

  async function signOut() {
    setBusy(true);
    setError("");
    try {
      const result=await authClient.signOut();
      if(result.error){
        setError("Could not sign out. Please try again.");
      }else{
        setOpen(false);
        router.refresh();
      }
    }catch{
      setError("Could not sign out. Please try again.");
    }finally{
      setBusy(false);
    }
  }

  if(isPending) {
    return <span aria-label="Checking account status"
      className="ml-2 inline-flex h-9 w-9 shrink-0 animate-pulse rounded-full border border-white/20 bg-white/10" />;
  }

  if(!session?.user) {
    return (
      <Link href="/sign-in"
        className="ml-2 inline-flex shrink-0 items-center rounded-full border border-cyan-300/30 bg-white/[0.08] px-3.5 py-2 text-sm font-medium text-cyan-100 hover:bg-white/[0.14] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
        Sign in
      </Link>
    );
  }

  const name=session.user.name?.trim() || "DOT learner";
  return (
    <div ref={root} className="relative ml-2 shrink-0">
      <button
        type="button"
        aria-label="Open account menu"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={()=>{setError("");setOpen(value=>!value);}}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-cyan-300/40 bg-gradient-to-br from-blue-500 to-violet-600 text-xs font-bold text-white shadow-md shadow-black/20 hover:border-cyan-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
        title="My DOT account"
      >{initials(name)}</button>
      {open&&(
        <div role="group" aria-label="Account options"
          className="absolute right-0 top-[calc(100%+0.65rem)] z-[90] w-[min(19rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-600/60 bg-[#132238] p-3 text-left text-white shadow-2xl shadow-black/40">
          <div className="border-b border-white/10 px-2 pb-3">
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Signed in to DOT AI</p>
            <p className="mt-1 truncate text-sm font-semibold" title={name}>{name}</p>
            <p className="mt-0.5 truncate text-xs text-slate-300" title={session.user.email}>
              {session.user.email}
            </p>
          </div>
          <Link href="/profile" onClick={()=>setOpen(false)}
            className="mt-2 block rounded-lg px-3 py-2.5 text-sm text-slate-100 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300">
            My profile
          </Link>
          <button type="button" disabled={busy} onClick={signOut}
            className="block w-full rounded-lg px-3 py-2.5 text-left text-sm text-slate-100 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300 disabled:opacity-50">
            {busy?"Signing out…":"Sign out"}
          </button>
          {error&&<p role="alert" className="px-3 pt-2 text-xs text-rose-300">{error}</p>}
        </div>
      )}
    </div>
  );
}
