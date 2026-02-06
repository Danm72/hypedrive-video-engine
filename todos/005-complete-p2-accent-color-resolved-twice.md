---
status: pending
priority: p2
issue_id: "005"
tags: [code-review, architecture, separation-of-concerns]
dependencies: []
---

# resolvedAccentColor Logic Creates Confusing Component Contract

## Problem Statement

AnimatedCard.tsx (line 100-101) silently overrides the `accentColor` prop based on background brightness:

```typescript
const resolvedAccentColor = resolvedTextColor === '#ffffff' ? '#ffffff' : accentColor;
```

This means on dark backgrounds, the accent color is always forced to white regardless of what the caller passes. The manifest already handles this correctly by specifying `"accentColor": "#FFFFFF"` on dark cards. The component is solving a problem the manifest already solves, and the component's override is invisible to callers.

A manifest author who passes `accentColor: "#FF0000"` on a dark card would see white highlights instead — violating the Principle of Least Surprise.

## Findings

- **Architecture agent**: Separation of concerns issue — component makes design decisions that belong in the scene layer
- **Simplicity agent**: Redundant with explicit accentColor in manifest data
- **TypeScript agent**: Surprising behavior, prop sometimes honored and sometimes overridden

## Proposed Solutions

### Option A: Remove resolvedAccentColor, pass accentColor directly (Recommended)
- Delete lines 100-101
- Pass `accentColor` directly to `renderHighlightedText`
- Let manifest authors control accent color explicitly
- **Pros**: Simpler, predictable, respects caller intent
- **Cons**: Manifests that forget to set contrasting accent on dark cards will look odd
- **Effort**: Trivial
- **Risk**: Low

### Option B: Move resolution to AnimatedCardScene
- Do the brightness check in the scene layer instead of the component
- **Pros**: Component stays purely presentational
- **Cons**: Still auto-resolving instead of trusting the manifest
- **Effort**: Small
- **Risk**: Low

## Technical Details

**Affected files:**
- `src/components/AnimatedCard.tsx` (lines 100-101, 152, 167)

## Acceptance Criteria

- [ ] AnimatedCard renders exactly the accentColor it receives
- [ ] No silent override of caller-provided props
- [ ] Demo manifest dark cards still look correct (already have explicit accentColor)

## Work Log

| Date | Action | Learnings |
|------|--------|-----------|
| 2026-02-06 | Created from code review | Auto-resolution was added during visual polish |
