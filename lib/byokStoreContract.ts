import type { ByokEncryptedSessionRecord } from "./byokSessionCrypto";

/**
 * BYOK-R4A: durable provider-credential store CONTRACT, not an adapter.
 *
 * R4B must choose and separately configure a production-capable storage
 * backend with atomic compare-and-set and expiring records. Never use
 * process-global Maps as a production implementation on serverless hosts.
 */
export type ByokGenerationReservation =
  | { readonly status:"reserved";readonly reservationId:string }
  | { readonly status:"missing" | "expired" | "busy" | "exhausted" };

/**
 * The store MUST:
 *  - persist only AES-GCM encrypted credentials, never raw API keys or tokens;
 *  - look up only SHA-256 bearer-token verifiers;
 *  - enforce the *shorter* of 30 minutes absolute and 15 minutes idle
 *    at every operation, with bounded physical TTL and deletion on expiry;
 *  - count quota and claim concurrency atomically, across all instances;
 *  - keep at most one active model request per browser session;
 *  - consume a generation allowance at reservation, even if provider fails;
 *  - use a short lease for in-flight work and release it after completion;
 *  - never reset the original creation timestamp on activity;
 *  - support immediate revocation (server-side delete, not cookie-only);
 *  - make a missing/expired/revoked record indistinguishable to callers;
 *  - avoid key/token payloads in logs, traces, exceptions and backups.
 */
export interface ByokEncryptedSessionStore {
  /** Atomic write-if-absent. TTL <= original absolute lifetime. */
  create(
    record:ByokEncryptedSessionRecord, absoluteTtlSeconds:number,
  ):Promise<boolean>;
  /** Atomic gate checks deadlines, quota, lease state, increments usage. */
  reserveGeneration(
    sessionHash:string, nowMs:number, leaseMs:number,
  ):Promise<ByokGenerationReservation>;
  /** Release a matching lease only; do not refund consumed quota. */
  finishGeneration(
    sessionHash:string, reservationId:string,
  ):Promise<void>;
  /** Read only the encrypted record; fail closed if expired or missing. */
  read(
    sessionHash:string,nowMs:number,
  ):Promise<ByokEncryptedSessionRecord|null>;
  /** Immediately revoke server-side, including any active lease. */
  revoke(sessionHash:string):Promise<void>;
}

/** No store or provider implementation exists in R4A. */
export const BYOK_STORE_LIVE = false as const;
