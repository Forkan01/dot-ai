import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe,expect,it } from "vitest";
import {
  compareNeonSessionRows,snapshotNeonSessionRows,
  DOT_NEON_REVOCATION_READ_ONLY,
} from "../lib/dotNeonRevocationEvidence.mjs";

const path="scripts/r4b6c6-neon-revocation-check.mjs";
const source=readFileSync(resolve(process.cwd(),path),"utf8");
const ids=["session_R4B6C6_A_100","session_R4B6C6_B_200"];
const rows=(items:string[])=>items.map(id=>({id}));

describe("R4B6C6 read-only local Neon session-row deletion evidence",()=>{
  it("uses a single-removed-row, no-added-row rule for revocation evidence",()=>{
    const before=snapshotNeonSessionRows(rows(ids));
    const after=snapshotNeonSessionRows(rows([ids[1]]));
    expect(compareNeonSessionRows(before,after)).toEqual({
      revocationObserved:true,reason:"one-session-row-deleted",
      beforeCount:2,afterCount:1,
    });
  });

  it("does not mistake no database change for revocation",()=>{
    const snap=snapshotNeonSessionRows(rows(ids));
    expect(compareNeonSessionRows(snap,snap).revocationObserved).toBe(false);
    expect(compareNeonSessionRows(snap,snap).reason).toBe("no-session-row-deleted");
  });

  it("marks concurrent login and logout as inconclusive",()=>{
    const before=snapshotNeonSessionRows(rows(ids));
    const after=snapshotNeonSessionRows(rows([ids[1],"session_R4B6C6_C_300"]));
    expect(compareNeonSessionRows(before,after).reason)
      .toBe("inconclusive-concurrent-changes");
  });

  it("marks multiple simultaneous removals as inconclusive",()=>{
    const before=snapshotNeonSessionRows(rows(ids));
    const after=snapshotNeonSessionRows([]);
    expect(compareNeonSessionRows(before,after).reason)
      .toBe("inconclusive-concurrent-changes");
  });

  it("rejects a missing initial active session",()=>{
    const before=snapshotNeonSessionRows([]);
    const after=snapshotNeonSessionRows([]);
    expect(()=>compareNeonSessionRows(before,after)).toThrow();
  });

  it("rejects repeated, malformed, oversized or raw email identifiers",()=>{
    for(const bad of [
      [{id:ids[0]},{id:ids[0]}],
      [{id:"person@example.com"}],
      [{id:"bad id"}],
      [{id:"short"}],
      [{id:123}],
      [{id:null}],
      null,
      Array.from({length:1001},(_,i)=>({id:"session_"+String(i).padStart(8,"0")})),
    ])expect(()=>snapshotNeonSessionRows(bad)).toThrow();
  });

  it("has an explicit opt-in flag, local host, and dedicated Neon-only guards",()=>{
    expect(source).toContain('const FLAG="--read-only"');
    expect(source).toContain('process.env.BETTER_AUTH_URL!=="http://localhost:3000"');
    expect(source).toContain('process.env.DOT_GOOGLE_AUTH_ENABLED!=="true"');
    expect(source).toContain('process.env.NODE_ENV==="production"');
    expect(source).toContain('db.pathname!=="/neondb"');
    expect(source).toContain('db.hostname.endsWith(".neon.tech")');
    expect(source).toContain("!stdin.isTTY");
  });

  it("runs only SELECT on the server, never writes or stores tokens",()=>{
    expect(DOT_NEON_REVOCATION_READ_ONLY).toBe(true);
    expect(source).toContain('SELECT "id" FROM "session"');
    expect(source).toContain('rowMode:"array"');
    expect(source).not.toMatch(/\b(DELETE|UPDATE|INSERT|DROP|CREATE\s+TABLE)\b/i);
    expect(source).not.toContain("localStorage");
    expect(source).not.toContain("writeFile");
    expect(source).not.toContain('SELECT "token"');
    expect(source).not.toContain('process.env.GOOGLE_CLIENT_SECRET');
  });

  it("prints only aggregate evidence and explicitly disclaims cookie replay",()=>{
    expect(source).toContain("compareNeonSessionRows(before,after)");
    expect(source).toContain("browserCookieReplayVerified:false");
    expect(source).toContain("byokEnabled:false");
    expect(source).toContain("Aborts automatically after 3 minutes");
    expect(source).not.toContain("console.log(row.id)");
    expect(source).not.toContain("console.log(process.env");
  });
});
