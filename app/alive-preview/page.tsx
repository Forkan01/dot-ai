import DotAlivePreview from "@/components/DotAlivePreview";

/**
 * Isolated DOT Alive visual QA route. Denied by Next.js proxy in production.
 * C6 may render the shared aquarium on / behind a reversible release gate.
 */
export default function AlivePreviewPage() {
  return <DotAlivePreview />;
}
