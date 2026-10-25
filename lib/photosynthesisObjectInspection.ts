import type {
  PhotosynthesisConcept, PhotosynthesisStage,
  PhotosynthesisVisualStory,
} from "@/lib/photosynthesisDotVisuals";

/**
 * E4-B3C-AE — read-only inspection/selection contract for the accepted
 * AD photosynthesis illustration. No visual object creation, model query,
 * physics simulation, scene mutation, local storage or live API dispatch.
 */
export interface PhotosynthesisSelection {
  readonly selectedId: PhotosynthesisConcept | null;
  readonly stage: PhotosynthesisStage;
}

export interface PhotosynthesisObjectConnection {
  readonly id: string;
  readonly direction: "incoming" | "outgoing";
  readonly otherId: PhotosynthesisConcept;
  readonly otherLabel: string;
  readonly label: string;
  readonly stage: PhotosynthesisStage;
}

export interface PhotosynthesisObjectInspector {
  readonly id: PhotosynthesisConcept;
  readonly label: string;
  readonly role: string;
  readonly explanation: string;
  readonly question: string;
  readonly stage: PhotosynthesisStage;
  readonly stageTitle: string;
  readonly connections: readonly PhotosynthesisObjectConnection[];
  readonly synthetic: true;
  readonly readOnly: true;
}

interface ObjectCopy {
  readonly stage: PhotosynthesisStage;
  readonly role: string;
  readonly explanation: string;
  readonly question: string;
}

const OBJECT_COPY: Readonly<Record<PhotosynthesisConcept, ObjectCopy>> = {
  sunlight: {
    stage: 0,
    role: "Energy source",
    explanation: "Sunlight provides the light energy captured by chlorophyll in green leaves. Light is energy, not a material mixed into the plant.",
    question: "What captures the Sun's light energy inside the leaf?",
  },
  leaf: {
    stage: 0,
    role: "Photosynthesis site",
    explanation: "Green leaves contain chlorophyll and chloroplasts. They absorb light and take in carbon dioxide. Photosynthetic reactions ultimately make sugars and release oxygen.",
    question: "Which inputs reach the leaves, and which products leave them?",
  },
  roots: {
    stage: 1,
    role: "Water uptake",
    explanation: "Roots take up water from soil. Water travels upward through the plant toward the leaves where photosynthesis uses it.",
    question: "How does water reach the leaves from the soil?",
  },
  "carbon-dioxide": {
    stage: 1,
    role: "Carbon source from air",
    explanation: "Carbon dioxide enters leaves from the surrounding air. Its carbon atoms help form sugars during photosynthesis.",
    question: "Where does the carbon in the plant's new sugars come from?",
  },
  water: {
    stage: 1,
    role: "Raw material from soil",
    explanation: "The plant absorbs water through its roots. Water supplies matter for photosynthesis, and oxygen released during photosynthesis comes from water.",
    question: "Which part of the plant absorbs water?",
  },
  sugar: {
    stage: 2,
    role: "Stored chemical energy",
    explanation: "Photosynthesis produces sugars that can store chemical energy, supply material for growth, and be transported around the plant. The hexagon is symbolic, not a full glucose structural formula.",
    question: "How can a plant use the sugars it makes?",
  },
  oxygen: {
    stage: 2,
    role: "Released product",
    explanation: "Photosynthesis releases oxygen gas, represented by O₂. Oxygen can leave the leaves and enter the surrounding air.",
    question: "Which gas is released as a product of photosynthesis?",
  },
};

/** Validated against the exact accepted scene IDs; copies never mutate AD. */
function assertStory(story: PhotosynthesisVisualStory): void {
  if (!story || story.readOnly !== true || story.synthetic !== true ||
      story.providerRequests !== 0 || story.sceneMutations !== 0 ||
      !Array.isArray(story.glyphs) || !Array.isArray(story.flows) ||
      !Array.isArray(story.stages)) {
    throw new RangeError("AE requires the accepted offline AD visual story");
  }
  const actual = story.glyphs.map(g => g.id);
  const expected = Object.keys(OBJECT_COPY);
  if (actual.length !== expected.length ||
      new Set(actual).size !== expected.length ||
      expected.some(id => !actual.includes(id as PhotosynthesisConcept))) {
    throw new RangeError("AE scene object identities changed");
  }
  if (story.stages.length !== 3 ||
      story.stages.some((stage, index) => stage.index !== index)) {
    throw new RangeError("AE staged story is not supported");
  }
  const objects = new Set(actual);
  if (story.flows.some(f =>
    !objects.has(f.from) || !objects.has(f.to) ||
    ![0, 1, 2].includes(f.stage))) {
    throw new RangeError("AE story contains an unknown relationship");
  }
}

export function choosePhotosynthesisObject(
  story: PhotosynthesisVisualStory,
  id: PhotosynthesisConcept
): PhotosynthesisSelection {
  assertStory(story);
  if (!Object.hasOwn(OBJECT_COPY, id)) {
    throw new RangeError("AE unknown selectable DOT object");
  }
  return {
    selectedId: id,
    stage: OBJECT_COPY[id].stage,
  };
}

export function choosePhotosynthesisStage(
  story: PhotosynthesisVisualStory,
  stage: PhotosynthesisStage
): PhotosynthesisSelection {
  assertStory(story);
  if (stage !== 0 && stage !== 1 && stage !== 2) {
    throw new RangeError("AE unknown photosynthesis stage");
  }
  return { selectedId: null, stage };
}

export function inspectPhotosynthesisObject(
  story: PhotosynthesisVisualStory,
  selectedId: PhotosynthesisConcept | null
): PhotosynthesisObjectInspector | null {
  assertStory(story);
  if (selectedId === null) return null;
  if (!Object.hasOwn(OBJECT_COPY, selectedId)) {
    throw new RangeError("AE cannot inspect unknown DOT object");
  }
  const info = OBJECT_COPY[selectedId];
  const owner = story.glyphs.find(g => g.id === selectedId);
  if (!owner) throw new RangeError("AE object unavailable");
  const connections = story.flows.flatMap(flow => {
    if (flow.from !== selectedId && flow.to !== selectedId) return [];
    const direction = flow.to === selectedId ? "incoming" as const : "outgoing" as const;
    const otherId = direction === "incoming" ? flow.from : flow.to;
    const other = story.glyphs.find(g => g.id === otherId);
    if (!other) throw new RangeError("AE broken relationship reference");
    return [{
      id: flow.id,
      direction,
      otherId,
      otherLabel: other.label,
      label: flow.label,
      stage: flow.stage,
    }];
  });
  return {
    id: owner.id,
    label: owner.label,
    role: info.role,
    explanation: info.explanation,
    question: info.question,
    stage: info.stage,
    stageTitle: story.stages[info.stage].title,
    connections,
    synthetic: true,
    readOnly: true,
  };
}

/** Strict selection-specific relationship highlighting, always read-only. */
export function highlightPhotosynthesisFlow(
  story: PhotosynthesisVisualStory,
  selection: PhotosynthesisSelection,
  flowId: string
): boolean {
  assertStory(story);
  const flow = story.flows.find(item => item.id === flowId);
  if (!flow) return false;
  return selection.selectedId !== null
    ? flow.from === selection.selectedId || flow.to === selection.selectedId
    : flow.stage === selection.stage;
}
