---
status: pending
priority: p3
issue_id: "011"
tags: [code-review, dx, ergonomics]
dependencies: []
---

# animateIn Must Be Set at 3 Nesting Levels in CameraSequence

## Problem Statement

In camera-sequence scenes, disabling entrance animations requires setting `animateIn: false` at three separate nesting levels:

```json
{
  "animateIn": false,        // controls CameraSequenceScene's own spring
  "data": {
    "animateIn": false,      // passed through to the nested scene (e.g., SplitIntro)
    "panel": {
      "data": {
        "animateIn": false   // passed through to the terminal component
      }
    }
  }
}
```

A parent disabling animation does not propagate to children. The manifest author must remember to set it at every level.

## Proposed Solutions

### Option A: Cascade animateIn from parent to children
- When CameraSequenceScene element has `animateIn: false`, automatically inject it into nested scene data
- **Pros**: Better DX, less error-prone manifests
- **Cons**: Removes ability to have static parent with animated child
- **Effort**: Small
- **Risk**: Low

### Option B: Document the pattern
- Add a comment or manifest authoring guide explaining the triple-nesting
- **Pros**: Zero code change
- **Cons**: Doesn't improve DX
- **Effort**: Trivial
- **Risk**: None

## Technical Details

**Affected files:**
- `src/scenes/CameraSequenceScene.tsx` (element rendering loop)
- Manifest authoring documentation

## Acceptance Criteria

- [ ] Setting `animateIn: false` on a camera-sequence element disables animations at all nesting levels

## Work Log

| Date | Action | Learnings |
|------|--------|-----------|
| 2026-02-06 | Created from code review | Architecture agent identified ergonomics concern |
