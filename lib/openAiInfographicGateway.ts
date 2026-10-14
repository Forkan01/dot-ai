import type { DotAiRequest } from "@/lib/aiCommandAdapter";
import type { OpenAiGatewayOptions } from "@/lib/openAiPlanGateway";
import type { InfographicAiPlan } from "@/lib/infographicAiPlanning";

/**
 * T24-M RED — server-side Responses API adapter for strictly versioned
 * semantic infographic proposals, NOT T20 DOT text commands.
 *
 * Never import into a client component. Tests inject mock fetch and
 * must never make a real provider request. No user approval happens here:
 * a generated plan is always a proposal and never mutates the DOT scene.
 */
export async function generateOpenAiInfographicPlan(
  _request: DotAiRequest,
  _options: OpenAiGatewayOptions
): Promise<InfographicAiPlan> {
  throw new Error("T24-M RED: generate validated infographic proposal");
}
