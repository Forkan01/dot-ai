#!/usr/bin/env node
/**
 * R4B-6C6 Neon logout-deletion witness (operator-controlled).
 *
 * Explicit opt-in, LOCAL DEV ONLY, SQL SELECT ONLY, zero cookie/token capture,
 * no disk writes, no mutation or network request to Gemini/Upstash.
 *
 * Run after signing in and before clicking Sign out:
 *   node --env-file=.env.local scripts/r4b6c6-neon-revocation-check.mjs --read-only
 *
 * Session row IDs remain only in this process's memory. The printed evidence
 * is aggregate, never the identifiers, credentials, names or emails.
 */
import pg from "pg";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import {
  compareNeonSessionRows,snapshotNeonSessionRows,
} from "../lib/dotNeonRevocationEvidence.mjs";

const FLAG="--read-only";
const QUERY='SELECT "id" FROM "session"';
const MAX_WAIT_MS=180_000;
const TIMEOUT_MS=8_000;

function assertDevSettings() {
  if(process.argv.length!==3 || process.argv[2]!==FLAG ||
    process.env.NODE_ENV==="production" ||
    process.env.DOT_GOOGLE_AUTH_ENABLED!=="true" ||
    process.env.BETTER_AUTH_URL!=="http://localhost:3000" ||
    typeof process.env.DATABASE_URL!=="string") {
    throw Error("Local read-only verification is disabled or unconfigured");
  }
  let db;
  try {db=new URL(process.env.DATABASE_URL);}
  catch {throw Error("Local development database is not configured");}
  if(!["postgres:","postgresql:"].includes(db.protocol) ||
    !db.hostname.endsWith(".neon.tech") ||
    db.username.length===0 || db.password.length===0 ||
    db.pathname!=="/neondb" || db.hash!=="" ||
    process.env.DATABASE_URL.includes("\n")) {
    throw Error("Refusing non-development Neon database");
  }
  if(!stdin.isTTY)throw Error("This check must be run interactively");
  return process.env.DATABASE_URL;
}

async function collect(client) {
  // READ ONLY. Fetch only opaque SQL row IDs, never a bearer session token.
  const result=await client.query({
    text:QUERY,
    rowMode:"array",
    query_timeout:TIMEOUT_MS,
  });
  // rowMode array means rows look like [opaque-id].
  return snapshotNeonSessionRows(result.rows.map(row=>({id:row[0]})));
}

async function run() {
  const connectionString=assertDevSettings();
  const client=new pg.Client({
    connectionString,
    connectionTimeoutMillis:6_000,
    query_timeout:TIMEOUT_MS,
    statement_timeout:TIMEOUT_MS,
    application_name:"dot-local-revocation-readonly",
  });
  let rl;
  try {
    await client.connect();
    // The user signs out AFTER this snapshot. DB row IDs remain in RAM.
    const before=await collect(client);
    if(before.size===0) {
      throw Error("No sessions exist in the development database. Sign in first");
    }

    stdout.write("DOT R4B-6C6 / Neon read-only revocation check\n");
    stdout.write("Initial database snapshot captured (identifiers hidden).\n");
    stdout.write("Now click Sign out in DOT AI on localhost:3000.\n");
    stdout.write("Then return here and press ENTER to compare SQL session rows.\n");
    stdout.write("Aborts automatically after 3 minutes. No cookies are captured.\n");

    rl=createInterface({input:stdin,output:stdout});
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),MAX_WAIT_MS);
    try {
      await rl.question("Press ENTER after signing out: ",{
        signal:controller.signal,
      });
    }finally {
      clearTimeout(timeout);
      rl.close();
      rl=undefined;
    }
    const after=await collect(client);
    const evidence=compareNeonSessionRows(before,after);
    stdout.write(JSON.stringify({
      check:"dot-neon-session-row-deletion-v1",
      ...evidence,
      browserCookieReplayVerified:false,
      byokEnabled:false,
    },null,2)+"\n");
    if(!evidence.revocationObserved)process.exitCode=1;
  }finally {
    rl?.close();
    await client.end().catch(()=>undefined);
  }
}

try {
  await run();
}catch{
  // Never print postgres/network error objects. Their messages may contain
  // connection URLs or session tokens supplied by a malicious environment.
  console.error("DOT revocation check unavailable or inconclusive. No credentials printed.");
  process.exitCode=1;
}
