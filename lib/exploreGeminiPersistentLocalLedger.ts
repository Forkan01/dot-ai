import {
  closeSync, constants, fsyncSync, lstatSync, openSync, realpathSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { isAbsolute, join, relative, resolve } from "node:path";

/**
 * E4-B3C-R — non-disposable same-machine attempt ledger.
 *
 * It exercises actual exclusive-create filesystem state across process
 * restarts. It is NOT real Google-project authorization, tamperproof or
 * cross-machine uniqueness. This module has NO transport or key reader.
 *
 * Only a separate, explicitly approved local host may later decide whether
 * these primitives suit the chosen human-supervised single-machine threat
 * model. All results unconditionally DENY provider dispatch.
 */
const SHA256 = /^[a-f0-9]{64}$/;
const MAX_DIRECTORY = 1024;
const ATTEMPT_SUFFIX = ".attempt-spent";

export function getDotGeminiTrialStateDirectory(): string {
  // Deliberately outside the Git checkout and not influenced by caller input.
  return join(homedir(), ".dot-ai-gemini-trial-ledger");
}

export interface GeminiLocalLedgerBindingV1 {
  /** SHA-256 binding prepared externally; not proof of a real Google project. */
  readonly projectBindingDigest: string;
  /** SHA-256 exact serialized request body; never store the raw body. */
  readonly requestDigest: string;
}

export type GeminiLocalLedgerInspectionV1 = {
  readonly status: "available-offline" | "consumed-offline" | "blocked";
  readonly reason: string | null;
  readonly stateDirectorySafe: boolean;
  readonly filesystemExclusiveCreate: boolean;
  readonly windowsAclVerified: false;
  readonly operatorAuthenticated: false;
  readonly globalOneUseVerified: false;
  readonly credentialLoaded: false;
  readonly dispatchAllowed: false;
};

export type GeminiLocalLedgerReservationV1 =
  | {
      readonly status: "attempt-reserved-offline";
      readonly reason: null;
      readonly localAttemptConsumed: true;
      readonly windowsAclVerified: false;
      readonly operatorAuthenticated: false;
      readonly globalOneUseVerified: false;
      readonly credentialLoaded: false;
      readonly dispatchAllowed: false;
    }
  | {
      readonly status: "blocked";
      readonly reason: string;
      readonly localAttemptConsumed: boolean;
      readonly windowsAclVerified: false;
      readonly operatorAuthenticated: false;
      readonly globalOneUseVerified: false;
      readonly credentialLoaded: false;
      readonly dispatchAllowed: false;
    };

function safeInput(value: unknown): value is GeminiLocalLedgerBindingV1 {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const proto: unknown = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return false;
  const properties = Object.getOwnPropertyDescriptors(value);
  const keys = Object.keys(properties);
  if (keys.length !== 2 || !keys.includes("projectBindingDigest") ||
    !keys.includes("requestDigest")) return false;
  // An untrusted accessor must never run (especially a malicious key getter).
  const projectValue: unknown = properties.projectBindingDigest.value;
  const requestValue: unknown = properties.requestDigest.value;
  return typeof projectValue === "string" && SHA256.test(projectValue) &&
    typeof requestValue === "string" && SHA256.test(requestValue);
}

function within(parent: string, candidate: string): boolean {
  const subpath = relative(parent, candidate);
  return subpath === "" || (
    subpath !== ".." && !subpath.startsWith(`..${process.platform === "win32" ? "\\" : "/"}`) &&
    !isAbsolute(subpath)
  );
}

function safeRoot(root: string): boolean {
  if (!root || !isAbsolute(root) || root.length > MAX_DIRECTORY) return false;
  const absolute = resolve(root);
  // Keep trial state out of the repo and its descendants, even if passed in.
  if (within(resolve(process.cwd()), absolute)) return false;
  const actual = lstatSync(absolute);
  if (!actual.isDirectory() || actual.isSymbolicLink() ||
    realpathSync.native(absolute) !== absolute) return false;
  if (process.platform !== "win32") {
    if ((actual.mode & 0o077) !== 0) return false;
    if (typeof process.getuid === "function" && actual.uid !== process.getuid()) return false;
  }
  // Windows NTFS ACLs are not verified by Node's fs.mode; never assert so.
  return true;
}

function inspection(
  status: GeminiLocalLedgerInspectionV1["status"],
  reason: string | null,
  rootSafe: boolean,
): GeminiLocalLedgerInspectionV1 {
  return {
    status, reason, stateDirectorySafe: rootSafe,
    filesystemExclusiveCreate: rootSafe,
    windowsAclVerified: false, operatorAuthenticated: false,
    globalOneUseVerified: false, credentialLoaded: false,
    dispatchAllowed: false,
  };
}
function denied(
  reason: string, possiblyConsumed: boolean,
): GeminiLocalLedgerReservationV1 {
  return {
    status: "blocked", reason, localAttemptConsumed: possiblyConsumed,
    windowsAclVerified: false, operatorAuthenticated: false,
    globalOneUseVerified: false, credentialLoaded: false,
    dispatchAllowed: false,
  };
}

/** Read-only inspection. A malformed/preexisting claim ALWAYS counts spent. */
export function inspectGeminiLocalAttemptOffline(
  binding: GeminiLocalLedgerBindingV1,
  stateDirectory: string,
): GeminiLocalLedgerInspectionV1 {
  try {
    if (!safeInput(binding) || typeof stateDirectory !== "string" ||
      !safeRoot(stateDirectory)) {
      return inspection("blocked", "R_LOCAL_ROOT_OR_BINDING_INVALID", false);
    }
    const path = join(resolve(stateDirectory),
      `${binding.projectBindingDigest}${ATTEMPT_SUFFIX}`);
    try {
      lstatSync(path);
      return inspection("consumed-offline", "R_LOCAL_ATTEMPT_ALREADY_SPENT", true);
    } catch (error) {
      if (error instanceof Error && "code" in error &&
        (error as NodeJS.ErrnoException).code === "ENOENT") {
        return inspection("available-offline", null, true);
      }
      return inspection("blocked", "R_LOCAL_INSPECTION_UNCERTAIN", true);
    }
  } catch {
    return inspection("blocked", "R_LOCAL_INSPECTION_UNAVAILABLE", false);
  }
}

/**
 * Non-disposable reservation primitive for FUTURE reviewed local host.
 * A reservation is treated as SPENT even before any dispatch. Never delete
 * an attempt file on errors, timeout, response rejection or process restart.
 *
 * The caller-chosen directory/binding can be bypassed by an untrusted caller:
 * this is NOT a stand-alone spend authority. No route or CLI exposes it.
 */
export function reserveGeminiLocalAttemptOffline(
  binding: GeminiLocalLedgerBindingV1,
  stateDirectory: string,
): GeminiLocalLedgerReservationV1 {
  const checked = inspectGeminiLocalAttemptOffline(binding, stateDirectory);
  if (checked.status === "consumed-offline") {
    return denied("R_LOCAL_ATTEMPT_ALREADY_SPENT", true);
  }
  if (checked.status !== "available-offline" || !safeInput(binding)) {
    return denied(checked.reason ?? "R_LOCAL_RESERVATION_REJECTED", false);
  }
  const path = join(resolve(stateDirectory),
    `${binding.projectBindingDigest}${ATTEMPT_SUFFIX}`);
  let fd: number;
  try {
    fd = openSync(path,
      constants.O_CREAT | constants.O_EXCL | constants.O_WRONLY |
        (constants.O_NOFOLLOW ?? 0), 0o600);
  } catch (error) {
    if (error instanceof Error && "code" in error &&
      (error as NodeJS.ErrnoException).code === "EEXIST") {
      return denied("R_LOCAL_ATTEMPT_ALREADY_SPENT", true);
    }
    return denied("R_LOCAL_RESERVATION_UNCERTAIN", true);
  }
  try {
    const bytes = JSON.stringify({
      format: "dot-local-one-shot-v1",
      projectBindingDigest: binding.projectBindingDigest,
      requestDigest: binding.requestDigest,
      outcome: "spent-before-any-send",
    });
    writeFileSync(fd, `${bytes}\n`, "utf8");
    fsyncSync(fd);
  } catch {
    // The exclusive create may already be durable; never refund or retry.
    return denied("R_LOCAL_WRITE_UNCERTAIN", true);
  } finally {
    try {
      closeSync(fd);
    } catch {
      // Closed handle uncertainty cannot turn into dispatch approval.
    }
  }
  // Directory fsync is not guaranteed on Windows. This is NOT a power-loss
  // or cross-host durability guarantee.
  return {
    status: "attempt-reserved-offline", reason: null,
    localAttemptConsumed: true, windowsAclVerified: false,
    operatorAuthenticated: false, globalOneUseVerified: false,
    credentialLoaded: false, dispatchAllowed: false,
  };
}
