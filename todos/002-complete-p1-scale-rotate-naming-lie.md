---
status: pending
priority: p1
issue_id: "002"
tags: [code-review, naming, architecture]
dependencies: []
---

# ScaleRotatePresentation No Longer Rotates

## Problem Statement

`ScaleRotatePresentation` in `src/compositions/VideoFromManifest.tsx` had its rotation replaced with `translateY`, but the component name, props type, factory function, and manifest transition enum still say "ScaleRotate". This is a naming lie that will confuse anyone reading the code or authoring manifests.

The manifest transition type `'scale-rotate'` is a public API surface (manifest authors use it). The name no longer reflects behavior.

## Findings

- **Architecture agent**: The component name is misleading — does scale + translateY, not scale + rotate
- **Pattern agent**: Props changed from `rotationDeg` to `enterTranslateY`/`exitTranslateY` but name unchanged
- **Simplicity agent**: The demo manifest no longer uses `scale-rotate` at all (all switched to `"type": "none"`)
- **TypeScript agent**: HIGH severity naming regression

## Proposed Solutions

### Option A: Rename to ScaleSlide (Recommended)
- Rename `ScaleRotatePresentation` → `ScaleSlidePresentation`
- Rename `ScaleRotateProps` → `ScaleSlideProps`
- Rename `scaleRotate()` → `scaleSlide()`
- Update manifest enum: add `'scale-slide'`, keep `'scale-rotate'` as alias for backward compat
- Update switch case in `getTransitionPresentation`
- **Pros**: Accurate naming, backward compatible
- **Cons**: Touches multiple locations
- **Effort**: Small
- **Risk**: Low

### Option B: Remove entirely
- If no production manifest uses `scale-rotate`, delete the entire presentation (~35 LOC)
- Keep only fade, slide, wipe, zoom transitions
- **Pros**: Simplest, removes dead code
- **Cons**: Loses the subtle transition effect if needed later
- **Effort**: Small
- **Risk**: Low (if truly unused)

### Option C: Add comment explaining the discrepancy
- Leave the name but add a prominent comment
- **Pros**: Zero effort
- **Cons**: The name still lies, comments rot
- **Effort**: Trivial
- **Risk**: Medium — naming debt accumulates

## Recommended Action
_To be filled during triage_

## Technical Details

**Affected files:**
- `src/compositions/VideoFromManifest.tsx` (lines 31-73, 118-121, 137-138)
- `src/types/manifest.ts` (line 10 — TransitionSchema enum)
- Any manifest files using `"type": "scale-rotate"`

## Acceptance Criteria

- [ ] Component name matches behavior (scale + translateY or scale + slide)
- [ ] Manifest transition type string matches behavior
- [ ] Existing manifests using `scale-rotate` still work (alias or migration)

## Work Log

| Date | Action | Learnings |
|------|--------|-----------|
| 2026-02-06 | Created from code review | Rotation was replaced with translateY in visual polish pass |

## Resources
- Architecture review finding 2h
- Pattern recognition finding 2d
- TypeScript review finding #2
