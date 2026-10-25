import {
  AlClassicInfographic,AlInfographicPageSelector,
  type AlInfographicSelectorProps,
} from "@/components/AlInfographicPageSelector";
import "./al-infographic.css";

/**
 * Keep direct/legacy synchronous T24 SSR behavior intact; only real
 * request-scoped searchParams enter the separate async opt-in selector.
 */
export default function InfographicPage({
  searchParams,
}:Partial<AlInfographicSelectorProps> = {}) {
  if (!searchParams) return <AlClassicInfographic />;
  return <AlInfographicPageSelector searchParams={searchParams} />;
}
