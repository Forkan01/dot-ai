# DOT AI — T24-R3-B2-B Real Browser QA Checklist

Status: **Manual QA started; root HTML hydration warning under investigation** (October 15, 2026). Automated B2-B GREEN is confirmed: **1,273/1,273 Vitest tests across 102 test files**, ESLint, TypeScript and Next.js production build all passed. This checklist is a real-browser gate, not proof of functionality. Feature branch: `feature/t24-infographic-scene-spec`. No change to main/development.

## Run the demo

```powershell
git pull origin feature/t24-infographic-scene-spec
npm run dev
```

Open the local URL printed by Next.js (normally `http://localhost:3000`) in a desktop Chromium/Firefox browser. Select **Infographic Demo** from DOT's preview mode selector. Do not click Edit infographic until after the guide tests. The project is local; none of these tests require calling an AI provider.

## Desktop acceptance checks

Mark each check PASS or FAIL; include a screenshot/small error snippet if failed.

- **B1 — Default R2 intact:** On opening Infographic Demo there are two existing Canvas layers, semantic text and original **Play**, **Reset** and **Timeline** controls. The teaching play/seek controls are not yet visible. DOT Play moves particles; no guide starts spontaneously.
- **B2 — Manual learner mode:** Click **Start guide**. Intro shows its heading and scope note, with **Step 1 of 3**; no fade/hidden text. Click **Next** and check Step 2 shows the full motion panel/text/Earth reference and connector immediately; click **Last** and **First**. All manual steps have fully visible semantics.
- **B3 — Explicit animation start:** With guide active, click **Animate explanation**. It resets to teaching time 0, enters an independent animated teaching region and shows **Pause guide**, **Restart guide**, **Manual guide**, teaching progress slider and teaching time. New semantic content fades in. No DOT particle position moves solely from starting the guide.
- **B4 — Animated step reveal and auto-stop:** Play from 0 through the 4-second demo. The introduction fades, then Step 2 introduces the panel/text/link without re-fading the heading/scope note; connector targets the current Earth pose. The guide reaches Step 3 and stops at **4.0s**. Existing particle clock remains where it was if its Play control was not pressed.
- **B5 — Teaching pause/seek/restart:** Click **Animate explanation**, pause during motion, move **Seek guided explanation timeline** to about 1.5s; content stops changing when paused. Click **Play guide** and resume from chosen teaching time; click **Restart guide** and confirm time 0, paused until explicit Play.
- **B6 — Independent DOT playback:** While teaching guide is paused at 1.5s, click the **separate** DOT **Play** control. DOT particles move and relationship anchors follow their pose, but teaching time/step remain fixed. Pause/seek DOT and confirm guide time remains fixed. With both playing, confirm both advance without resetting each other.
- **B7 — Navigation and lifecycle safety:** During guided animation, click R2 **Next** or **Previous**: guided playback exits animated mode, selects the target step and reveals it *fully*, keeping DOT time unchanged. Click **Exit guide**: return to default infographic. Start another guide, click **Edit infographic**, and confirm the guide disappears and the browser console has no errors. Cancel import/errors should not destroy a valid guide; importing an accepted project should close it.
- **B8 — Accessibility and reduced motion:** Tab through teaching buttons and sliders; focus indicators appear, native keyboard slider keys work, and a screen reader can identify region and actions. Set OS/browser **Reduce Motion** ON, refresh, start/animate guide: all semantics appear immediately upon each step (no invisible first-frame nodes), but each teaching step still lasts its authored duration. Restore preference after test.
- **B9 — Mobile viewport and resizing:** Use browser responsive mode around **390 × 844** and a smaller viewport. Check the learner panel scrolls, both control sets remain reachable, connector/panel/semantic geometry is aligned after resize, and changing viewport never silently saves or edits the project.
- **B10 — No unrelated regressions:** Switch from Infographic Demo back to **Shape Morph** and **Sun & Earth**. Controls in those modes should work normally. No extra Canvas element, unexpected browser error, or API request should appear from pure teaching playback.

## What to report

Send a compact result, e.g.:

```text
Browser: Chrome/Firefox, desktop OS
B1 PASS, B2 PASS, B3 PASS, B4 FAIL (new text invisible at 1.5s), ...
Console errors: none / paste the first relevant error
```

If any check fails, do not mark B2-B as browser GREEN; capture reproducer, screen view and browser console message, implement a small fix on feature branch, rerun affected focused + full tests/lint/typecheck/build, and re-test the failed browser action. Keep two distinct milestones: **B2-B automated GREEN** vs **B2-B browser acceptance**. A manual test checklist is necessary because SSR/source-string smoke tests cannot validate interactive requestAnimationFrame behavior, focus, accessibility or mobile layout.

## Local test log housekeeping

If PowerShell generated `b2b-focused.log` and `b2b-full.log` in the repository root, `git status` will show them as **untracked**. They are disposable *only once saved or no longer needed*:

```powershell
Remove-Item .\b2b-focused.log, .\b2b-full.log
git status
```

Keep diagnostic logs **outside** the Git repository in future, rather than adding them to commits. No paid AI calls or data migration are necessary for this QA.


## October 15, 2026 — Browser QA diagnostic: root HTML attribute mismatch

The user started Next.js 16.3.5 dev server successfully (`GET / 200`), then reported a React hydration **attribute mismatch at the root `<html>`**, not inside an infographic component. The error diff mentions an unexpected inline style `transition-property: none; margin-right: 0px`. Source inspection of `app/layout.tsx` confirmed the root HTML is statically rendered with `lang` and Geist class names but **does not define an inline style attribute**. The repo's `app/globals.css` also does not write an HTML style attribute. This suggests a root DOM modification at runtime or by browser/tooling, but the cause remains *unconfirmed*.

**Do not mark B2-B browser accepted until this is isolated**, and do not mask it with `suppressHydrationWarning` or rewrite app hydration behavior without evidence. First reproduce `http://localhost:3000` in a clean Chrome Incognito/Guest profile with extensions disabled, open DevTools Console and reload. If the warning disappears, isolate the responsible extension; if it persists, compare View Source `<html>` with live `document.documentElement.getAttribute("style")`, check dev overlay and/or production build (`npm run build; npm run start`), and inspect any root DOM write before React hydration. The user has not yet supplied B1–B10 functional results.

**No application code changed in response to the warning.** Root cause is still being investigated. Automated 1,273-test GREEN remains distinct from real browser acceptance.
