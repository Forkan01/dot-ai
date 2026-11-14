# DOT Mesh Engine G3 — Target-driven IK and collision admission

Status: implementation on a draft feature branch, stacked on G2 PR #32.
No local Windows test, browser visual QA, API usage, deployment, or merge
has occurred during authoring.

## Intent

G3 follows the approved Mesh Only direction. DOT Engine now can accept
a desired target point instead of manually specifying shoulder/elbow
angles. A future Gemini planner or local trained model could submit
the same strictly validated geometry goals. G3 itself calls no AI.

## Implemented

1. lib/dotMeshInverseKinematics.ts:
   - Analytic deterministic two-revolute-joint planar IK using G2
     shoulder, elbow and tool geometry. The target is the actual
     offset gripper tip, NOT merely the wrist pivot.
   - Computes positive/negative elbow branches; checks authored joint
     limits, selects the configuration nearest the preferred pose,
     and verifies actual tool position using independent G2 FK.
   - Returns reached with numerical error, unreachable, or joint-limited.
     Does not silently clamp impossible user targets to fake success.

2. lib/dotMeshCollision.ts:
   - True triangle-triangle separating-axis collision checks in
     transformed 2D space, with an AABB broad-phase.
   - Explicit forbidden semantic-object pairs prevent checking intended
     overlaps at joints or permitted contact with a workpiece.
   - Bounded comparisons and pair counts. Discrete collision detection
     is NOT a physics engine or continuous swept-volume guarantee.

3. lib/dotMeshTargetPlanner.ts:
   - Smooth target approach, hold, and return timeline from IK angles.
   - Validates swept geometry bounds and forbidden mesh collisions at
     54 sampled frames before accepting the motion.
   - Returns blocked on collisions or off-stage trajectory.
   - This sampling cannot prove a collision cannot happen between frames.

4. lib/dotMeshG3TargetDemo.ts:
   - Reuses the G2 arm and mesh anatomy with expanded joint range,
     a reachable workpiece and a static collision guard.
   - Four choices: approach workpiece, high target, center target,
     and intentionally beyond reach (honestly rejected).
   - Uses 39 local mesh units as the gripper tool-tip reference.

5. components/DotMeshG3Session.tsx:
   - Isolated full-screen Mesh Only viewer, target buttons, subtle
     target reticle, result/error notices, Pause/Replay, reduced motion,
     and footer-safe layout on the existing DOT Signature Background.
   - Invalid targets preserve the previous accepted safe animation.
   - Options > Samples > G3 target-driven robot · Offline mesh IK.
   - No old G1/G2 scenes or paid Gemini routes are changed.

6. tests/dotEngineG3TargetIK.test.ts:
   - Numerical target/FK accuracy; joint-limit and unreachable cases;
     deterministic motion; real triangle SAT with an AABB false-positive
     counterexample; deliberate obstacle blocking; mesh-only rendering.
   - Verifies no API fetch and preservation of prior samples.

## Important boundaries

This is rigid 2D TWO-JOINT IK, not general multi-joint 3D robotics.
The wrist keeps its rest angle and fingers do not actively close.
Collision safety currently tests discrete sampled frames and selected
forbidden pairs; there is no continuous collision guarantee, automatic
obstacle bypass, mass/dynamics simulator or path optimizer.
The target-workpiece interaction is intentionally allowed contact.

## Windows verification — all offline

Stop your current Next.js dev server, then run:

    git fetch origin
    git switch --track origin/feature/dot-engine-g3-target-ik-collision

    npm run test:g3
    npx tsc --noEmit
    npm run lint

After focused tests pass:

    npm run test:mesh:regression
    npm run build

The full suite is reserved for major milestone / merge review.
Do not execute Gemini POSTs for this offline milestone.

Browser:

    npm run dev -- --hostname 127.0.0.1

Open http://127.0.0.1:3000 ->
Options -> Samples -> G3 target-driven robot · Offline mesh IK

Visual QA:
- Recognizable solid robot arm; connections stay fixed at every joint.
- Workpiece and target reticle are visible and not in the caption area.
- Approach workpiece: the gripper TOOL TIP (not just wrist) reaches target.
- High and center targets yield different valid joint poses.
- Beyond reach produces a clear rejection with no unsafe new movement.
- Arm, guard and moving mesh stay inside stage, on desktop/mobile.
- Pause/replay and reduced-motion stills remain functional.
- No DOT particle effects, no new API requests, no Gemini costs.

Future: more general joint constraints, multi-joint IK, spatial path
planning, continuous collision checks, advanced parametric CAD geometry,
then a separately enabled Gemini semantic mesh planner or local trained
geometry model. Both must pass the same deterministic geometry validator.

Keep G3 draft/unmerged until local tests and user visual confirmation.
