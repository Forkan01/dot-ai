"use client";

import { useState, type JSX } from "react";
import type { MultiObjectScene } from "@/lib/multiObjectScenes";
import type {
  InfographicEditorHistory,
  InfographicEditAction,
} from "@/lib/infographicEditor";
import type { InfographicBoxV1, InfographicLinkV1 } from "@/lib/infographicScene";

/**
 * T24-E — accessible, explicit local infographic authoring controls.
 * No DOT particles, project storage or AI endpoints are touched here.
 * All proposed changes go through the caller's validated edit actions.
 */
export interface InfographicEditorPanelProps {
  readonly history: InfographicEditorHistory;
  readonly scene: MultiObjectScene;
  readonly onAction: (action: InfographicEditAction) => void;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
}

const RELATIONS: readonly InfographicLinkV1["relation"][] = [
  "explains", "flows-to", "causes", "compares-with",
];

function nextId(prefix: string, existing: ReadonlySet<string>): string {
  let count = 1;
  while (existing.has(prefix + "-" + count)) count += 1;
  return prefix + "-" + count;
}

export default function InfographicEditorPanel({
  history, scene, onAction, onUndo, onRedo,
}: InfographicEditorPanelProps): JSX.Element {
  const { nodes, links } = history.layer;
  const selected = nodes.find((node) => node.id === history.selectedNodeId);
  const ids = new Set(nodes.map((node) => node.id));
  const [source, setSource] = useState(nodes[0]?.id ?? "");
  const [target, setTarget] = useState(nodes[1]?.id ?? "");
  const [relation, setRelation] =
    useState<InfographicLinkV1["relation"]>("explains");
  const [referenceId, setReferenceId] = useState(scene.objects[0]?.id ?? "");
  const effectiveReferenceId = scene.objects.some((obj) => obj.id === referenceId)
    ? referenceId : (scene.objects[0]?.id ?? "");
  const effectiveSource = ids.has(source) ? source : (nodes[0]?.id ?? "");
  const effectiveTarget = ids.has(target) && target !== effectiveSource
    ? target
    : (nodes.find((node) => node.id !== effectiveSource)?.id ?? "");

  const addText = () => {
    onAction({
      type: "add-node",
      node: {
        id: nextId("text", ids), kind: "text", role: "body",
        text: "New explanation",
        box: { x: 0.1, y: 0.17, width: 0.4, height: 0.15 },
      },
    });
  };

  const addPanel = () => {
    onAction({
      type: "add-node",
      node: {
        id: nextId("panel", ids), kind: "panel", role: "callout",
        box: { x: 0.12, y: 0.42, width: 0.35, height: 0.25 },
      },
    });
  };

  const addReference = () => {
    if (!scene.objects.some((obj) => obj.id === effectiveReferenceId)) return;
    onAction({
      type: "add-node",
      node: {
        id: nextId("ref", ids), kind: "primitive-ref",
        role: "illustration", objectId: effectiveReferenceId,
      },
    });
  };

  const updateBox = (
    box: InfographicBoxV1,
    field: keyof InfographicBoxV1,
    raw: string
  ) => {
    if (!selected || selected.kind === "primitive-ref" ||
        raw.trim().length === 0) return;
    const value = Number(raw);
    if (!Number.isFinite(value)) return;
    const updated = { ...box, [field]: value };
    if (updated.x < 0 || updated.y < 0 ||
        updated.width <= 0 || updated.height <= 0 ||
        updated.x + updated.width > 1 ||
        updated.y + updated.height > 1) return;
    onAction({ type: "set-box", nodeId: selected.id, box: updated });
  };

  const addLink = () => {
    if (!ids.has(effectiveSource) || !ids.has(effectiveTarget) ||
        effectiveSource === effectiveTarget) return;
    onAction({
      type: "add-link",
      link: {
        id: nextId("link", new Set(links.map((link) => link.id))),
        from: effectiveSource, to: effectiveTarget, relation,
      },
    });
  };

  return (
    <section aria-label="Infographic editor"
      className="space-y-4 rounded-xl border border-white/15 bg-black/85 p-4 text-white">
      <h2 className="font-semibold">Infographic editor</h2>
      <p className="text-xs text-white/60">
        Edit semantic text, panels and relationships. DOT particles remain independent.
      </p>

      <div className="flex flex-wrap gap-2">
        <button type="button" aria-label="Add infographic text"
          onClick={addText}
          className="rounded bg-blue-600 px-3 py-2 text-xs hover:bg-blue-500">
          Add text
        </button>
        <button type="button" aria-label="Add infographic panel"
          onClick={addPanel}
          className="rounded bg-blue-600 px-3 py-2 text-xs hover:bg-blue-500">
          Add panel
        </button>
      </div>

      <div className="flex items-center gap-2 text-xs">
        <label htmlFor="infographic-object-reference">DOT object</label>
        <select id="infographic-object-reference"
          aria-label="Infographic DOT object"
          value={effectiveReferenceId}
          onChange={(event) => setReferenceId(event.currentTarget.value)}
          className="min-w-0 flex-1 rounded border border-white/20 bg-neutral-900 p-2">
          {scene.objects.map((object) => (
            <option key={object.id} value={object.id}>
              {object.label ?? object.id}
            </option>
          ))}
        </select>
        <button type="button" aria-label="Add infographic DOT reference"
          onClick={addReference} disabled={scene.objects.length === 0}
          className="rounded border border-white/20 p-2 disabled:opacity-40">
          Add reference
        </button>
      </div>

      <div className="flex gap-2">
        <button type="button" aria-label="Undo infographic edit"
          onClick={onUndo} disabled={history.past.length === 0}
          className="rounded border border-white/20 px-3 py-2 text-xs disabled:opacity-40">
          Undo
        </button>
        <button type="button" aria-label="Redo infographic edit"
          onClick={onRedo} disabled={history.future.length === 0}
          className="rounded border border-white/20 px-3 py-2 text-xs disabled:opacity-40">
          Redo
        </button>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-medium">Elements</h3>
        <ul aria-label="Infographic elements" className="space-y-1">
          {nodes.length === 0 && (
            <li className="text-xs text-white/60">No infographic elements yet</li>
          )}
          {nodes.map((node) => (
            <li key={node.id}>
              <button type="button"
                aria-label={"Select infographic node " + node.id}
                aria-pressed={history.selectedNodeId === node.id}
                onClick={() => onAction({ type: "select-node", nodeId: node.id })}
                className="w-full rounded border border-white/15 p-2 text-left text-xs aria-pressed:bg-blue-600">
                <span className="font-medium">{node.id}</span>
                <span className="ml-2 text-white/60">
                  {node.kind === "text" ? node.text
                    : node.kind === "panel" ? node.role
                    : node.objectId}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {selected && (
        <div className="space-y-3 border-t border-white/15 pt-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Selected: {selected.id}</h3>
            <button type="button" aria-label="Delete selected infographic node"
              onClick={() => onAction({
                type: "remove-node", nodeId: selected.id,
              })}
              className="rounded border border-rose-500/40 px-2 py-1 text-xs text-rose-300">
              Delete
            </button>
          </div>

          {selected.kind === "text" && (
            <label className="block space-y-1 text-xs">
              <span>Explanation text</span>
              <textarea key={selected.id + "-" + selected.text} rows={3}
                aria-label="Edit selected infographic text"
                defaultValue={selected.text}
                maxLength={2048}
                onBlur={(event) => {
                  const value = event.currentTarget.value;
                  if (value.trim().length > 0 && value !== selected.text) {
                    onAction({ type: "edit-text", nodeId: selected.id, text: value });
                  }
                }}
                className="w-full resize-y rounded border border-white/20 bg-neutral-900 p-2" />
            </label>
          )}

          {selected.kind !== "primitive-ref" && (
            <div className="grid grid-cols-2 gap-2">
              {(["x", "y", "width", "height"] as const).map((field) => (
                <label key={field} className="block space-y-1 text-xs">
                  <span>{field.toUpperCase()}</span>
                  <input type="number"
                    aria-label={"Infographic box " +
                      (field === "x" ? "X" : field === "y" ? "Y"
                        : field === "width" ? "Width" : "Height")}
                    min={0} max={1} step={0.01}
                    key={selected.id + "-" + field + "-" + selected.box[field]}
                    defaultValue={selected.box[field]}
                    onBlur={(event) =>
                      updateBox(selected.box, field, event.currentTarget.value)}
                    className="w-full rounded border border-white/20 bg-neutral-900 p-2" />
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="space-y-2 border-t border-white/15 pt-3">
        <h3 className="text-sm font-medium">Concept relationships</h3>
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1 text-xs">
            <span>From</span>
            <select aria-label="Infographic link source"
              value={effectiveSource}
              onChange={(event) => setSource(event.currentTarget.value)}
              className="w-full rounded border border-white/20 bg-neutral-900 p-2">
              {nodes.map((node) => (
                <option key={node.id} value={node.id}>{node.id}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs">
            <span>To</span>
            <select aria-label="Infographic link target"
              value={effectiveTarget}
              onChange={(event) => setTarget(event.currentTarget.value)}
              className="w-full rounded border border-white/20 bg-neutral-900 p-2">
              {nodes.map((node) => (
                <option key={node.id} value={node.id}>{node.id}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="block space-y-1 text-xs">
          <span>Relationship</span>
          <select aria-label="Infographic relation type" value={relation}
            onChange={(event) => setRelation(
              event.currentTarget.value as InfographicLinkV1["relation"]
            )}
            className="w-full rounded border border-white/20 bg-neutral-900 p-2">
            {RELATIONS.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </label>
        <button type="button" aria-label="Add infographic relationship"
          onClick={addLink} disabled={nodes.length < 2}
          className="rounded bg-blue-600 px-3 py-2 text-xs disabled:opacity-40">
          Add link
        </button>
        <ul className="space-y-1">
          {links.map((link) => (
            <li key={link.id} className="flex items-center justify-between gap-2 text-xs">
              <span>{link.from} {link.relation} {link.to}</span>
              <button type="button"
                aria-label={"Remove infographic link " + link.id}
                onClick={() => onAction({ type: "remove-link", linkId: link.id })}
                className="rounded border border-white/20 p-1">
                Remove
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
