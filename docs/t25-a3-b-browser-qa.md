# DOT AI — T25-A3-B Browser QA: Responsive Lesson Progress

Status: **T25-A3-B ACCEPTED — automated GREEN and user-confirmed five-check browser acceptance**.

## Before browser QA

After the user's machine confirms the focused 35-test suite, complete 1,434-test projected suite, ESLint, TypeScript, optimized Next.js build and clean synchronized feature branch, run `npm run dev`. Open `http://localhost:3000/infographic` in a Chrome profile with the problematic extensions disabled.

## Real interactive acceptance — report B1–B8 PASS/FAIL

1. **Initial student experience:** The original Sun/Earth DOT scene appears with precisely two particle/relationship canvas layers; the learner sees Start guide and DOT animation controls, **without** Lesson steps progress until Start guide. No authoring/file controls.
2. **Start guide creates progress:** Press **Start guide**. A readable step-outline card appears showing `Step 1 of 3` and the **actual three T24 authored titles** (How DOT explains motion, Follow the DOT object, Review the relationship). Only the first is visually current. Guide narration appears in the existing T24 guide control separately.
3. **Manual navigation:** Press **Next**, **Previous**, **Last**, **First** on the **existing** guided lesson buttons. The outline, progress indicator and current-step highlight stay synchronized with the selected authored guide step, including correct button disabled states. A previous step is only a previous *position*, not marked “mastered.”
4. **Teaching animation:** Press **Animate explanation** and verify the highlight follows the T24 teaching sequence; use **Pause**, **Restart**, seek within the **teaching** timeline, then return to manual mode. No new timer, duplicate control panel or missing scene focus.
5. **Independent DOT animation:** Move the real DOT timeline slider or Play/Pause/Reset the DOT particles while the guide is paused or animating. The lesson step should change **only** when T24's teaching playback changes, not when DOT motion time changes.
6. **Mobile scroll and accessibility:** At ~390×844px and a desktop viewport, confirm the student card remains internally scrollable, the horizontal step titles can be scrolled without clipping, native progress/step outline is visible, and keyboard focus reaches Start/guide/animation/timeline controls. No overlay of the top Home/Explore/Infographic nav.
7. **Exit and legacy authoring:** Press **Exit guide**; the read-only outline disappears. Go to `/studio`, check default Shape Morph demo and the original Infographic Demo's **Edit infographic, Import JSON, Export JSON** remain. No student step outline appears in authoring variant.
8. **No regressions:** Open Home and Explore; check actual Explore zoom/pan and Sun/Earth object selection, the original Infographic semantic overlays, no browser hydration/console errors and no automatic model requests.

Please report `B1–B8 PASS`, or name any failed step and what actually happened. Test assertions based on SSR/source code cannot replace verifying this animation and visual layout in a browser.

The new step-progress UI is an ordinal location indicator, **not** evidence of comprehension or a learning score. No feature merges or publication are authorized.

 
## Verified automated gate

The user's Windows terminal confirmed **35/35 targeted tests** and **1,434/1,434 full tests across 111/111 files**, ESLint, TypeScript, optimized production build, and clean synchronized Git on `feature/t25-a3-b-lesson-progress`. This checklist now serves as the remaining *manual* acceptance gate; automated source/SSR tests alone do not prove mobile scrollability or dynamic step synchronization.


## User acceptance

User confirmed all five compact guided-lesson progress, playback and regression browser checks worked. This is a product acceptance confirmation, not a detailed item-by-item report of the extended eight-point checklist. The accepted source branch is `feature/t25-a3-b-lesson-progress`.
