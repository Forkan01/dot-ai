import type { InfographicAiPlan } from "@/lib/infographicAiPlanning";
import type { generateOpenAiInfographicPlan } from "@/lib/openAiInfographicGateway";

/**
 * T24-M RED — local-development-only, same-origin HTTP gateway.
 * Public deployments remain disabled until real authentication,
 * persistent rate limits and spending controls are implemented.
 */
export interface LocalInfographicAiDependencies {
  readonly enabled: boolean;
  readonly isDevelopment: boolean;
  readonly apiKey?: string;
  readonly model?: string;
  readonly generate?: typeof generateOpenAiInfographicPlan;
}

/**
 * Accept only {prompt,scene,infographic}. Build the model request on
 * the server from validated semantic data, never caller-supplied
 * instructions or credentials. Return only a validated InfographicAiPlan.
 */
export async function handleInfographicAiHttpRequest(
  _request: Request,
  _dependencies: LocalInfographicAiDependencies
): Promise<Response> {
  throw new Error("T24-M RED: validate local infographic AI HTTP request");
}

export type { InfographicAiPlan };
