---
status: pending
priority: p1
issue_id: "001"
tags: [code-review, architecture, consistency]
dependencies: []
---

# Font Defaults Fragmented Across 4 Locations

## Problem Statement

Font family defaults are defined in 4 different places with 4 different values, creating an inconsistency where different code paths produce different fonts:

| Location | Sans Font | Serif Font |
|----------|-----------|------------|
| `src/types/manifest.ts` (Zod schema) | `Inter` | `Playfair Display, Georgia, serif` |
| `src/lib/colors.ts` (`getThemeDefaults()`) | `Inter` | `Playfair Display, Georgia, serif` |
| `src/Root.tsx` (runtime loaded) | `Manrope` | `Cormorant Garamond` |
| `src/components/AnimatedCard.tsx` (component default) | `Source Sans 3, Inter, sans-serif` | `DM Serif Display, serif` |

The Zod schema is supposed to be the single source of truth for manifest defaults. Any manifest parsed through the schema (e.g., via validation scripts) gets `Playfair Display`, while Remotion Studio renders with `Cormorant Garamond`. AnimatedCard rendered without a scene wrapper defaults to yet another font (`DM Serif Display`).

## Findings

- **Architecture agent**: Schema/runtime default mismatch breaks the principle that Zod schema is source of truth
- **Pattern agent**: Three different serif fonts across the codebase — Playfair Display, Cormorant Garamond, DM Serif Display
- **TypeScript agent**: Font defaults fragmented across 4 locations, regression risk

## Proposed Solutions

### Option A: Update all locations to match Root.tsx (Recommended)
- Update `ThemeSchema` defaults to `Cormorant Garamond` / `Manrope`
- Update `getThemeDefaults()` to match
- Remove independent defaults from AnimatedCard (use theme props only)
- **Pros**: Single source of truth, consistent rendering
- **Cons**: Small effort, requires touching 3 files
- **Effort**: Small
- **Risk**: Low

### Option B: Remove AnimatedCard independent defaults only
- Keep schema and Root.tsx as-is, just remove AnimatedCard's own font defaults
- **Pros**: Minimal change
- **Cons**: Schema and runtime still disagree (Playfair vs Cormorant Garamond)
- **Effort**: Trivial
- **Risk**: Medium — schema drift remains

## Recommended Action
_To be filled during triage_

## Technical Details

**Affected files:**
- `src/types/manifest.ts` (line 51 — ThemeSchema serifFontFamily default)
- `src/lib/colors.ts` (lines 58-60 — getThemeDefaults)
- `src/Root.tsx` (lines 9-16 — font loading)
- `src/components/AnimatedCard.tsx` (lines 28-29 — component prop defaults)

## Acceptance Criteria

- [ ] Only ONE location defines font family defaults (the Zod schema)
- [ ] `getThemeDefaults()` returns values matching the schema
- [ ] AnimatedCard uses theme-provided fonts, not its own defaults
- [ ] Validation script and Remotion Studio produce identical font output

## Work Log

| Date | Action | Learnings |
|------|--------|-----------|
| 2026-02-06 | Created from code review | Font defaults drifted during visual polish pass |

## Resources
- Architecture review finding 2a
- Pattern recognition finding 3e
- TypeScript review finding #1
