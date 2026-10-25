import {
  AkClassicExplore, AkExplorePageSelector,
  type AkExploreSelectorProps,
} from "@/components/AkExplorePageSelector";
import "./ak-explore.css";

/**
 * Preserve the exact, synchronous Classic Explore tree for calls without
 * Next request props, including existing server-rendering regressions.
 * The actual Next.js 16 URL-based selection is a separate async server child.
 */
export default function ExplorePage({
  searchParams,
}: Partial<AkExploreSelectorProps> = {}) {
  if (!searchParams) {
    return <AkClassicExplore />;
  }
  return <AkExplorePageSelector searchParams={searchParams} />;
}
