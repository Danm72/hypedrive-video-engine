---
status: pending
priority: p2
issue_id: "006"
tags: [code-review, quality, dry]
dependencies: []
---

# Spring Configurations Are Scattered Magic Numbers

## Problem Statement

At least 5 different spring configurations are scattered inline across components with no named constants or documentation:

| Config | Files Using It |
|--------|---------------|
| `{damping: 15, stiffness: 120, mass: 0.8}` | Terminal.tsx, CodeBlock.tsx, VSCodePanel.tsx, camera.ts |
| `{damping: 18, stiffness: 120, mass: 0.9}` | AnimatedCard.tsx (enter) |
| `{damping: 18, stiffness: 100, mass: 1}` | SplitIntroScene.tsx, TitleCardScene.tsx |
| `{damping: 12, stiffness: 150, mass: 0.6}` | CameraSequenceScene.tsx |
| `{damping: 20, stiffness: 110, mass: 1}` | AnimatedCard.tsx (exit) |

The `{damping: 15, stiffness: 120, mass: 0.8}` config appears in 4 files. CameraSequenceScene already extracts its spring as `ENTRY_SPRING`, showing the pattern works.

## Proposed Solutions

### Option A: Create lib/springs.ts with named presets (Recommended)
```typescript
export const SPRING_PRESETS = {
  standardEnter: { damping: 15, stiffness: 120, mass: 0.8 },
  gentleEnter: { damping: 18, stiffness: 100, mass: 1 },
  cardEnter: { damping: 18, stiffness: 120, mass: 0.9 },
  quickEnter: { damping: 12, stiffness: 150, mass: 0.6 },
  softExit: { damping: 20, stiffness: 110, mass: 1 },
} as const;
```
- **Pros**: DRY, discoverable, easier to tune globally
- **Cons**: New file, needs buy-in on names
- **Effort**: Small
- **Risk**: Low

## Technical Details

**Affected files:**
- `src/components/Terminal.tsx`, `AnimatedCard.tsx`, `CodeBlock.tsx`, `VSCodePanel.tsx`
- `src/scenes/SplitIntroScene.tsx`, `TitleCardScene.tsx`, `CameraSequenceScene.tsx`
- `src/lib/camera.ts`
- New: `src/lib/springs.ts`

## Acceptance Criteria

- [ ] Common spring configs extracted to named constants
- [ ] Components reference named presets instead of inline objects
- [ ] Custom per-component tuning still possible via override

## Work Log

| Date | Action | Learnings |
|------|--------|-----------|
| 2026-02-06 | Created from code review | Pattern recognized: {15, 120, 0.8} used in 4 files |
