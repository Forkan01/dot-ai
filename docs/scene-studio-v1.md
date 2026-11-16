# Scene Studio V1 — local 2D motion-graphics authoring

Scene Studio is available at `/scene-studio` and from the DOT homepage **Options** menu. It is intentionally separate from the legacy `/studio` page and from DOTx Player. No video-generation API, Gemini request, AI endpoint, cloud save, or background service is used.

## Authoring workflow

1. Open the built-in **The Living Ocean** (16-second, three-scene) example or choose **New**.
2. Create, duplicate, reorder and delete scenes in the left rail.
3. Add geometric shapes, text, seaweed and stylized fish. Drag objects on the canvas; edit position, size, angle, color, transparency and text in the inspector.
4. Use the whole-film timeline to seek. To animate an object, create keyframes and set each keyframe's X/Y/rotation/opacity/scale. Both linear and smooth easing are available.
5. Play the complete film or seek to the beginning of any scene. Fade-in transitions are composited from the preceding final frame.
6. Choose an export resolution (**Full HD 1920 × 1080**, **QHD/2K 2560 × 1440**, or the legacy 960 × 540) and **30 or 60 fps**. New projects default to **1080p at 60 fps**. Export the editable `.dotscene.json` document, a full-resolution current-frame PNG, or a browser-recorded WebM/MP4 video (only formats supported by the browser). Choose whole film or current scene for video export.
7. Import a previously exported project JSON. Browser localStorage also autosaves one working copy.

## Project file contract (separate from DOTx)

`format: "dot-scene-studio"`, `version: 1`, `title`, `width`, `height`, `fps`, `scenes`. Each scene has `id`, `title`, `duration` (seconds), two gradient colors, `transition: "cut" | "fade"`, and ordered `objects`. Each object has a shape, center point, size, rotation, scale, opacity, fill color, text and sorted keyframes. Object positions and keyframes remain on a fixed **960 × 540 logical 16:9 stage** irrespective of export size. The editor preview renders at 960 × 540; PNG and video frames render natively at the chosen resolution. The project stores output width, height and fps separately from object geometry. Changing resolution does not alter composition or keyframe paths. Playback uses absolute seconds, so seeking never accumulates motion errors. Imported JSON is type-checked and bounded.

The format is not yet DOTx. Do **not** rename exported JSON to `.dotx` or change existing DOTx spec/player implementation as part of this project.

## Browser export constraints

The browser MediaRecorder records a canvas stream in real time with no audio track. The 60 fps setting is an encoding **target**, not a guarantee that a device/browser can produce 60 distinct frames per second, especially at 2560 × 1440. Browser-reported output dimensions and actual frame rate should be inspected after export. Scene Studio requests higher video bitrates for 1080p/1440p; browser encoders may ignore these settings. Browser video codecs vary: Chromium typically provides WebM; MP4 is used only where actually supported. Keep the tab visible for the duration of recording; browser throttling may affect frame cadence. Recording is limited to 180 seconds per export. Editable JSON and PNG remain usable if MediaRecorder is unavailable. Higher-fidelity/offline MP4, audio and frame sequences would need a future encoding pipeline.

## Local verification

From the branch on Windows PowerShell:

```powershell
npm ci
npx tsc --noEmit
npm run lint
npm test -- --run
npm run build
npm run dev -- --hostname 127.0.0.1
```

Visit `http://127.0.0.1:3000/scene-studio`. Verify the three-scene sample, play/pause/scrub, create/reorder/duplicate/delete scenes, create/edit/drag shapes, edit a keyframe, save/import JSON, PNG, short whole-film and selected-scene recordings. Change export resolution from 1080p to 1440p and confirm the composition stays identical. Check exported PNG dimensions (1920 × 1080 and 2560 × 1440), and check actual video dimensions/frame rate in a media inspector. Existing browser-autosaved V1 projects retain their original 960 × 540 / 30 fps setting until the resolution and fps controls are changed. Confirm the homepage Options menu links to Scene Studio, the homepage aquarium/particle and mesh generation remain unchanged, and Scene Studio causes no network/API requests.

This repository-only contribution has **not** had local browser QA or terminal verification unless a later PR update explicitly records them.
