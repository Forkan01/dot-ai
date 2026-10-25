import { acSyntheticPhotosynthesisEnvelope, previewGeminiAsDotLessons } from "@/lib/geminiDotOfflineBridge";
import type { Metadata } from "next";

/**
 * E4-B3C-AC standalone, noninteractive visual inspection route.
 * Pure synthetic public text, pre-rendered on the server. NO API requests,
 * runtime Gemini access, credential, auto-apply or storage mutation.
 * Existing Explore/Infographic routes and student home UI remain unchanged.
 */
export const metadata: Metadata = {
  title: "DOT AI — Gemini Visual Bridge (Offline Review)",
  description: "Offline synthetic Gemini text converted into DOT Explore and Infographic visual previews.",
};

const WIDTH = 800;
const HEIGHT = 600;

export default function AcOfflineVisualPreviewPage() {
  const result = previewGeminiAsDotLessons(
    acSyntheticPhotosynthesisEnvelope(), WIDTH, HEIGHT
  );
  const nodes = result.infographic.preview.proposedLayer.nodes;
  const links = result.infographic.preview.proposedLayer.links;
  const graph = new Map(nodes.filter(n => n.kind !== "primitive-ref")
    .map(n => [n.id, n] as const));

  return (
    <main className="min-h-screen bg-neutral-950 px-5 py-10 text-neutral-100">
      <div className="mx-auto max-w-6xl">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-teal-300">
          E4-B3C-AC · Synthetic data · No Gemini request
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          One explanation. Two DOT visual views.
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-neutral-400">
          This isolated preview converts the public photosynthesis explanation
          from the first successful trial into a validated Explore lesson
          and an editable Infographic proposal. Nothing is applied or saved.
          The content remains unverified and requires human approval.
        </p>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-neutral-800 bg-neutral-900/60 p-5">
            <h2 className="text-xl font-semibold">Explore — actual DOT particles</h2>
            <p className="mt-1 text-sm text-neutral-400">
              Three conceptual objects, each with 24 individually owned dots.
              Guided overview and focus viewpoints are available in the
              validated proposal, but this static inspection page does not play them.
            </p>
            <svg
              role="img"
              aria-label="Three conceptual photosynthesis stage objects formed from seventy-two DOT particles"
              viewBox="0 0 800 600"
              className="mt-5 w-full rounded-xl border border-neutral-800 bg-neutral-950"
            >
              {result.explore.dots.groups.map((group, index) => (
                <g key={group.objectId} fill={["#67e8f9", "#86efac", "#fcd34d"][index]}>
                  {group.dots.map(dot => (
                    <circle key={dot.id} cx={dot.x} cy={dot.y} r={3.5}/>
                  ))}
                </g>
              ))}
              {result.explore.dots.scene.objects.map(object => (
                <text
                  key={object.id}
                  x={object.position.x * WIDTH}
                  y={object.position.y * HEIGHT + 115}
                  fill="#f5f5f5" textAnchor="middle" fontSize="24"
                >{object.label}</text>
              ))}
            </svg>
          </section>

          <section className="rounded-2xl border border-neutral-800 bg-neutral-900/60 p-5">
            <h2 className="text-xl font-semibold">Infographic — semantic flow</h2>
            <p className="mt-1 text-sm text-neutral-400">
              Editable text, panels and connectors produced by the existing
              T24 process-flow compiler, pending approval.
            </p>
            <div
              className="relative mt-5 aspect-[4/3] overflow-hidden rounded-xl border border-neutral-800 bg-neutral-950"
              role="img"
              aria-label="Three-step photosynthesis infographic preview"
            >
              <svg viewBox="0 0 800 600" className="absolute inset-0 h-full w-full">
                {links.map(link => {
                  const from = graph.get(link.from), to = graph.get(link.to);
                  if (!from || !to || from.kind === "primitive-ref" ||
                      to.kind === "primitive-ref") return null;
                  return (
                    <line key={link.id}
                      x1={(from.box.x + from.box.width / 2) * WIDTH}
                      y1={(from.box.y + from.box.height / 2) * HEIGHT}
                      x2={(to.box.x + to.box.width / 2) * WIDTH}
                      y2={(to.box.y + to.box.height / 2) * HEIGHT}
                      stroke="#5eead4" strokeWidth={2} strokeDasharray="7 6" />
                  );
                })}
              </svg>
              {nodes.map(node => {
                if (node.kind === "primitive-ref") return null;
                const style = {
                  left: (node.box.x * 100) + "%",
                  top: (node.box.y * 100) + "%",
                  width: (node.box.width * 100) + "%",
                  height: (node.box.height * 100) + "%",
                };
                if (node.kind === "panel") {
                  return <div key={node.id} style={style}
                    className="absolute rounded-lg border border-teal-800/70 bg-teal-950/40"/>;
                }
                return <div key={node.id} style={style}
                  className={"absolute overflow-hidden text-center leading-snug " +
                    (node.role === "heading"
                      ? "text-sm font-semibold text-neutral-100 sm:text-base"
                      : "text-[10px] text-neutral-200 sm:text-xs")}>
                  {node.text}
                </div>;
              })}
            </div>
          </section>
        </div>

        <section className="mt-8 rounded-2xl border border-neutral-800 p-5">
          <h2 className="text-lg font-semibold">Guided teaching content</h2>
          <ol className="mt-4 grid gap-4 md:grid-cols-3">
            {result.steps.map(step => (
              <li key={step.index} className="rounded-xl bg-neutral-900 p-4">
                <span className="text-xs font-semibold text-teal-300">
                  Stage {step.index}
                </span>
                <h3 className="mt-1 font-semibold">{step.heading}</h3>
                <p className="mt-2 text-sm leading-6 text-neutral-300">
                  {step.explanation}
                </p>
              </li>
            ))}
          </ol>
          <p className="mt-5 text-xs text-neutral-500">
            Offline synthetic fixture · Unverified educational text ·
            No external provider call · No automatic scene mutation
          </p>
        </section>
      </div>
    </main>
  );
}
