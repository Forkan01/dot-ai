import { generateOpenAiPlan } from "@/lib/openAiPlanGateway";

/**
 * T21 — secured local-only AI planning HTTP adapter contract.
 *
 * The initial endpoint is OFF unless explicitly enabled in local development.
 * Deployed instances must fail closed until DOT has authenticated accounts and
 * persistent rate limiting. The public route will import this function.
 */
export interface LocalAiPlanDependencies {
  readonly enabled: boolean;
  readonly isDevelopment: boolean;
  readonly apiKey?: string;
  readonly model?: string;
  readonly generate?: typeof generateOpenAiPlan;
}

/**
 * Receive only the user's request and semantic scene metadata.
 * Never accept system prompts, secrets, an arbitrary provider URL, a model
 * choice or client-supplied pre-parsed commands. Return a validated *proposal*
 * only; the client must still use T20 review and explicit approval.
 */
export async function handleAiPlanHttpRequest(
  _request: Request,
  _dependencies: LocalAiPlanDependencies
): Promise<Response> {
  throw new Error("T21 HTTP RED: implement disabled-by-default local AI route");
}
