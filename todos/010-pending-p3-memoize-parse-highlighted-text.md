---
status: pending
priority: p3
issue_id: "010"
tags: [code-review, performance]
dependencies: []
---

# parseHighlightedText Called Every Frame With Same Input

## Problem Statement

`parseHighlightedText(headline)` and `parseHighlightedText(description)` run on every frame in AnimatedCard.tsx and SplitIntroScene.tsx. These inputs never change between frames. For a 35s video at 30fps, that's 1050 invocations producing identical results.

Similarly, `commandTimings` in Terminal.tsx and `getCameraView` keyframe sorting in camera.ts recompute identical results every frame.

## Proposed Solutions

### Option A: Wrap in useMemo with input string dependencies
```typescript
const headlineSegments = useMemo(() => parseHighlightedText(headline), [headline]);
```
- **Effort**: Trivial (one-line change per call site)
- **Risk**: None

## Technical Details

**Affected files:**
- `src/components/AnimatedCard.tsx` (lines 37-38)
- `src/scenes/SplitIntroScene.tsx` (lines 70, 83, 96)
- `src/components/Terminal.tsx` (lines 67-73 — commandTimings)
- `src/lib/camera.ts` (line 109 — keyframe sort)

## Acceptance Criteria

- [ ] parseHighlightedText results memoized with input as dependency
- [ ] commandTimings memoized with [commands, fps] as dependencies
- [ ] No regression in visual output

## Work Log

| Date | Action | Learnings |
|------|--------|-----------|
| 2026-02-06 | Created from code review | Performance agent identified per-frame recomputation |
