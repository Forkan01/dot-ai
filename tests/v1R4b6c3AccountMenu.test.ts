import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import StudentNavigation from "../components/StudentNavigation";
import { DotLocalAuthAvailabilityProvider } from "../components/DotLocalAuthAvailability";
import {
  dotLocalGoogleAuthStatus,
  DOT_GOOGLE_AUTH_PRODUCTION_ENABLED,
} from "../lib/dotLocalGoogleAuthGate";

const source=(path:string)=>readFileSync(resolve(process.cwd(),path),"utf8");

describe("R4B6C3 account menu — local identity UI without production exposure",()=>{
  it("retains original offline student navigation with the default-off context",()=>{
    const markup=renderToStaticMarkup(createElement(StudentNavigation,{active:"explore"}));
    expect(markup).toContain('aria-label="DOT learning navigation"');
    expect(markup).toContain('href="/explore"');
    expect(markup).toContain('href="/infographic"');
    expect(markup).not.toContain("Open account menu");
    expect(markup).not.toContain('href="/sign-in"');
  });

  it("does not fetch a session when local account availability is false",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try {
      const markup=renderToStaticMarkup(createElement(
        DotLocalAuthAvailabilityProvider,
        {enabled:false,children:createElement(StudentNavigation,{active:"home"})},
      ));
      expect(markup).toContain("Engine Lab");
      expect(markup).not.toContain("Open account menu");
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });

  it("passes only the readiness boolean from server RootLayout to browser context",()=>{
    const layout=source("app/layout.tsx");
    expect(layout).toContain("dotLocalGoogleAuthStatus().ready");
    expect(layout).toContain("enabled={localAuthEnabled}");
    expect(layout).toContain("<DotLocalAuthAvailabilityProvider");
    expect(layout).not.toContain("GOOGLE_CLIENT_SECRET");
    expect(layout).not.toContain("DATABASE_URL");
    expect(layout).not.toContain("BETTER_AUTH_SECRET");
  });

  it("enables account UI only under a dedicated availability context",()=>{
    const nav=source("components/StudentNavigation.tsx");
    expect(nav).toContain('"use client"');
    expect(nav).toContain("useDotLocalAuthAvailability()");
    expect(nav).toContain("{localAuthEnabled && <DotLocalAccountMenu />}");
  });

  it("provides a default false availability context and no persisted token storage",()=>{
    const ctx=source("components/DotLocalAuthAvailability.tsx");
    expect(ctx).toContain("createContext(false)");
    expect(ctx).toContain("value={enabled}");
    expect(ctx).not.toContain("localStorage");
    expect(ctx).not.toContain("sessionStorage");
    expect(ctx).not.toContain("NEXT_PUBLIC_");
  });

  it("uses the Better Auth validated browser session, not caller-provided identity",()=>{
    const menu=source("components/DotLocalAccountMenu.tsx");
    expect(menu).toContain("authClient.useSession()");
    expect(menu).toContain("session?.user");
    expect(menu).toContain("session.user.email");
    expect(menu).not.toContain("localStorage");
    expect(menu).not.toContain("sessionStorage");
  });

  it("offers visible, accessible account controls",()=>{
    const menu=source("components/DotLocalAccountMenu.tsx");
    expect(menu).toContain('aria-label="Open account menu"');
    expect(menu).toContain('aria-expanded={open}');
    expect(menu).toContain("My profile");
    expect(menu).toContain("Sign out");
    expect(menu).toContain('href="/profile"');
    expect(menu).toContain('href="/sign-in"');
  });

  it("signs out by invoking Better Auth instead of only hiding the avatar",()=>{
    const menu=source("components/DotLocalAccountMenu.tsx");
    expect(menu).toContain("await authClient.signOut()");
    expect(menu).toContain("if(result.error)");
    expect(menu).toContain("router.refresh()");
    expect(menu).toContain("setOpen(false)");
    expect(menu).not.toContain("window.location.assign");
  });

  it("keeps pending and error states accessible",()=>{
    const menu=source("components/DotLocalAccountMenu.tsx");
    expect(menu).toContain('aria-label="Checking account status"');
    expect(menu).toContain('role="alert"');
    expect(menu).toContain('event.key==="Escape"');
    expect(menu).toContain("disabled={busy}");
  });

  it("guards the profile page on the server before any account UI is rendered",()=>{
    const profilePage=source("app/profile/page.tsx");
    expect(profilePage).toContain('dynamic="force-dynamic"');
    expect(profilePage).toContain("if(!dotLocalGoogleAuthStatus().ready)notFound()");
    expect(profilePage.indexOf("notFound()")).toBeLessThan(profilePage.indexOf("<DotLocalProfile />"));
  });

  it("limits the client profile to display-only identity fields and sign-out",()=>{
    const profile=source("components/DotLocalProfile.tsx");
    expect(profile).toContain("authClient.useSession()");
    expect(profile).toContain("session.user.name");
    expect(profile).toContain("session.user.email");
    expect(profile).toContain("await authClient.signOut()");
    expect(profile).not.toContain("apiKey");
    expect(profile).not.toContain("GOOGLE_CLIENT_SECRET");
  });

  it("maintains the local-only production deny invariant",()=>{
    expect(DOT_GOOGLE_AUTH_PRODUCTION_ENABLED).toBe(false);
    expect(dotLocalGoogleAuthStatus({
      NODE_ENV:"production",
      DOT_GOOGLE_AUTH_ENABLED:"true",
    }).ready).toBe(false);
  });

  it("does not introduce new BYOK credential handlers",()=>{
    expect(source("lib/byokHttpContract.ts")).toContain("BYOK_HTTP_ROUTES_INSTALLED=false");
    expect(source("lib/byokPrivateHostComposition.ts")).toContain("BYOK_PRIVATE_HOST_COMPOSITION_LIVE=false");
  });
});
