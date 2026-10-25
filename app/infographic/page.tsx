import StudentInfographic from "@/components/StudentInfographic";
import {
  AlInfographicPageSelector,
  type AlInfographicSelectorProps,
} from "@/components/AlInfographicPageSelector";
import "./al-infographic.css";

/**
 * Keep the exact original T24/T25 component for direct/legacy synchronous
 * SSR calls. Only actual request-scoped Next.js 16 searchParams enter the
 * separate async selector; classic live requests still show the opt-in link.
 */
export default function InfographicPage({
  searchParams,
}:Partial<AlInfographicSelectorProps> = {}) {
  if (!searchParams) return <StudentInfographic />;
  return <AlInfographicPageSelector searchParams={searchParams} />;
}
