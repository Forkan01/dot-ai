import type { GeminiNativeTrialWireReviewV1 } from "@/lib/exploreGeminiNativeTrialWire";

/**
 * E4-B3C-G RED ONLY — native Interactions response compatibility contract.
 * This is an inert, OFFLINE fixture-review interface, not an API client.
 * Real Gemini access, auth, persistence, billing and dispatch are prohibited.
 */
export type GeminiNativeResponseFixtureReviewV1 =
  | {
      readonly status: "blocked";
      readonly reason: string;
      readonly requestDigest: null;
      readonly synthetic: true;
      readonly providerVerified: false;
      readonly dispatchAllowed: false;
    }
  | {
      readonly status: "native-response-fixture-reviewed-offline";
      readonly reason: null;
      readonly requestDigest: string;
      readonly inputTokens: number;
      readonly outputTokens: number;
      readonly thoughtTokens: number;
      readonly cachedTokens: number;
      readonly toolUseTokens: number;
      readonly totalTokens: number;
      readonly synthetic: true;
      readonly providerVerified: false;
      readonly dispatchAllowed: false;
    };

/**
 * Future separately approved GREEN will validate:
 * - exact offline E-stage wire fingerprint/model/256 output cap;
 * - one completed model_output containing bounded JSON-object text;
 * - documented thought/cached/tool/token counters without assuming
 *   total_tokens === input_tokens + output_tokens;
 * - strict nonnegative safe integer counts and upper safety bounds.
 *
 * No raw output, provider identity, token pricing or credentials are returned.
 * RED intentionally blocks every fixture, including valid synthetic fixtures.
 */
export function reviewGeminiNativeResponseFixtureOffline(
  wire: GeminiNativeTrialWireReviewV1,
  rawFixture: unknown,
): GeminiNativeResponseFixtureReviewV1 {
  void wire;
  void rawFixture;
  return {
    status: "blocked",
    reason: "E4_B3C_G_RED_NOT_IMPLEMENTED",
    requestDigest: null,
    synthetic: true,
    providerVerified: false,
    dispatchAllowed: false,
  };
}
