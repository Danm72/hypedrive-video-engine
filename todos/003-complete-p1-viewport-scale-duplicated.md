---
status: pending
priority: p1
issue_id: "003"
tags: [code-review, architecture, dry]
dependencies: []
---

# viewportScale Formula Duplicated With Different Bounds

## Problem Statement

Terminal.tsx and AnimatedCard.tsx independently compute an identical viewport scaling formula with different minimum clamp values:

- **AnimatedCard**: `Math.max(0.75, Math.min(1.35, Math.min(width / 1280, height / 720)))`
- **Terminal**: `Math.max(0.8, Math.min(1.35, Math.min(width / 1280, viewportHeight / 720)))`

The reference resolution `1280x720` and max `1.35` are implicit magic numbers. The difference between min `0.75` and `0.8` appears accidental. Other components (TitleCardScene, SplitIntroScene text) use hardcoded pixel sizes with no viewport scaling, creating inconsistent behavior at non-1080p resolutions.

## Findings

- **Architecture agent**: DRY violation, reference resolution 1280x720 is undocumented, inconsistent floor values
- **Pattern agent**: Duplicated cross-cutting concern, other components don't scale at all
- **Performance agent**: Computation is trivially cheap (no perf concern), but pattern will proliferate
- **TypeScript agent**: Inconsistent bounds, should be shared hook or utility

## Proposed Solutions

### Option A: Extract shared hook (Recommended)
```typescript
// src/lib/useViewportScale.ts
export function useViewportScale(opts?: { min?: number; max?: number }) {
  const { width, height } = useVideoConfig();
  const min = opts?.min ?? 0.8;
  const max = opts?.max ?? 1.35;
  return Math.max(min, Math.min(max, Math.min(width / 1280, height / 720)));
}
```
- Apply to Terminal, AnimatedCard, and eventually all components
- **Pros**: DRY, documented reference resolution, consistent scaling
- **Cons**: New file, need to decide on single min value
- **Effort**: Small
- **Risk**: Low

### Option B: Unify inline formula only
- Use same magic numbers in both files, add a comment
- **Pros**: Minimal change
- **Cons**: Still duplicated, no enforcement
- **Effort**: Trivial
- **Risk**: Medium — will diverge again

## Recommended Action
_To be filled during triage_

## Technical Details

**Affected files:**
- `src/components/Terminal.tsx` (lines 49-52)
- `src/components/AnimatedCard.tsx` (line 35)
- Potentially all scene/component files that use hardcoded pixel sizes

## Acceptance Criteria

- [ ] viewportScale computed from a single shared utility or hook
- [ ] Reference resolution (1280x720) documented as a named constant
- [ ] Min/max clamp values consistent or explicitly differentiated with rationale

## Work Log

| Date | Action | Learnings |
|------|--------|-----------|
| 2026-02-06 | Created from code review | Pattern was introduced during responsive scaling work |

## Resources
- Architecture review finding 2b
- Pattern recognition finding 2a
- Performance review item 1
