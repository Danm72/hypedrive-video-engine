---
status: pending
priority: p2
issue_id: "007"
tags: [code-review, consistency]
dependencies: []
---

# Default Values Disagree Between Scene Wrappers and Components

## Problem Statement

Several props have defaults defined at both the scene wrapper level AND the component level, with different values. The wrapper's default always wins, making the component default dead code:

| Prop | TerminalScene (wrapper) | Terminal (component) |
|------|------------------------|---------------------|
| height | `'70%'` | `'82%'` |
| mascotScale | `2` | `2.6` |

Similarly, `REFERENCE_COLORS.cardWarmGray` in `lib/colors.ts` is still `'#DADBD4'` but AnimatedCard's default bgColor changed to `'#FEFDF9'`.

## Proposed Solutions

### Option A: Single layer of defaults — scene wrapper is authoritative (Recommended)
- Update TerminalScene wrapper defaults to match current Terminal component defaults (or vice versa)
- Update `REFERENCE_COLORS.cardWarmGray` to `'#FEFDF9'` or add `cardWarmWhite`
- **Effort**: Trivial
- **Risk**: Low

### Option B: Remove component-level defaults entirely
- Components require all props, scene wrappers always provide them
- **Effort**: Small (requires making props non-optional)
- **Risk**: Low, but breaks direct component usage

## Technical Details

**Affected files:**
- `src/scenes/TerminalScene.tsx` (lines 20, 22)
- `src/components/Terminal.tsx` (lines 37, 39)
- `src/lib/colors.ts` (line 36)

## Acceptance Criteria

- [ ] No "dead code" defaults that can never be reached via normal scene system
- [ ] REFERENCE_COLORS matches actual defaults used in components

## Work Log

| Date | Action | Learnings |
|------|--------|-----------|
| 2026-02-06 | Created from code review | Defaults drifted during visual polish |
