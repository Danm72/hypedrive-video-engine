---
status: pending
priority: p2
issue_id: "004"
tags: [code-review, quality, correctness]
dependencies: []
---

# getColorBrightness Uses Naive Formula and Belongs in lib/colors.ts

## Problem Statement

`getColorBrightness` in AnimatedCard.tsx uses a simple RGB average `(r+g+b)/3` instead of perceptual brightness. Pure blue `#0000FF` and pure green `#00FF00` produce the same brightness (85) despite green appearing far brighter to humans. Additionally:

1. Function is defined as a closure inside the component, re-created every frame
2. Duplicate hex parsing — `lib/colors.ts` already has `hexToRgba` doing the same `parseInt(hex.slice(...))` work
3. Does not handle 3-digit hex (`#FFF`), 4-digit, or 8-digit hex codes

## Findings

- **TypeScript agent**: Poor brightness calculation, belongs in lib/colors.ts
- **Performance agent**: Closure allocation per frame is sloppy (though negligible cost)
- **Pattern agent**: Duplicates hex parsing from lib/colors.ts hexToRgba

## Proposed Solutions

### Option A: Extract to lib/colors.ts with proper formula (Recommended)
- Move to `lib/colors.ts` as a module-level utility
- Use ITU-R BT.601 formula: `0.299*R + 0.587*G + 0.114*B`
- Reuse existing `hexToRgba` for hex parsing
- Handle shorthand hex codes
- **Pros**: Correct, DRY, no per-frame allocation
- **Cons**: Small effort
- **Effort**: Small
- **Risk**: Low

### Option B: Just move to module scope
- Keep naive formula, just extract from component body
- **Pros**: Minimal change, fixes per-frame allocation
- **Cons**: Brightness calculation still wrong for saturated colors
- **Effort**: Trivial
- **Risk**: Low

## Technical Details

**Affected files:**
- `src/components/AnimatedCard.tsx` (lines 40-49, 52-72)
- `src/lib/colors.ts` (add brightness utility)

## Acceptance Criteria

- [ ] Brightness calculation uses perceptual luminance formula
- [ ] Function lives in lib/colors.ts, not inside a component
- [ ] Hex parsing reuses existing hexToRgba utility
- [ ] Pure green #00FF00 correctly identified as "bright" (dark text)

## Work Log

| Date | Action | Learnings |
|------|--------|-----------|
| 2026-02-06 | Created from code review | Naive RGB average fails for saturated green/blue |
