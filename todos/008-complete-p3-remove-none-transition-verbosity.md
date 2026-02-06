---
status: pending
priority: p3
issue_id: "008"
tags: [code-review, simplicity]
dependencies: []
---

# "none" Transition Type Is Verbose and Redundant

## Problem Statement

The demo manifest uses `{"type": "none", "durationMs": 0}` on 4 scenes. The code handles this with `transition.type !== 'none'`. But omitting the `transition` field entirely already works — the condition `transition &&` handles the absent case. The `"type": "none"` pattern adds a concept that doesn't need to exist.

## Proposed Solutions

### Option A: Remove transition field from scenes that need no transition
- Delete `"transition": {"type": "none", "durationMs": 0}` from manifest scenes
- Remove `transition.type !== 'none'` guard from VideoFromManifest.tsx
- **Effort**: Trivial
- **Risk**: Low

## Technical Details

**Affected files:**
- `public/manifests/demo.json` (4 occurrences)
- `src/compositions/VideoFromManifest.tsx` (line 186)
- Optionally remove `'none'` from TransitionSchema enum in `src/types/manifest.ts`

## Acceptance Criteria

- [ ] Scenes without transitions simply omit the `transition` field
- [ ] Code handles absent transition via existing `transition &&` guard

## Work Log

| Date | Action | Learnings |
|------|--------|-----------|
| 2026-02-06 | Created from code review | Simplicity agent identified redundancy |
