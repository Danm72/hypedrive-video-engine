---
status: pending
priority: p3
issue_id: "009"
tags: [code-review, performance]
dependencies: []
---

# CameraSequenceScene Computes Springs Before Visibility Check

## Problem Statement

In CameraSequenceScene.tsx, the `.map()` over elements computes 1-2 spring() calls per element per frame BEFORE checking if the element is visible to the camera (the `isNearCamera` check at line 109). For scenes with many elements, springs are computed for off-camera elements unnecessarily.

Currently scenes have 5-10 elements, so this is not a problem. At 20+ elements it would become noticeable.

## Proposed Solutions

### Option A: Reorder visibility check before spring computation
- Move the `isNearCamera` check before the spring calls
- Skip springs for elements that haven't entered yet AND are off-camera
- **Effort**: Small
- **Risk**: Low — need to handle the case where an element is off-camera but has entered

## Technical Details

**Affected files:**
- `src/scenes/CameraSequenceScene.tsx` (lines 68-111)

## Acceptance Criteria

- [ ] Off-camera elements that haven't entered yet skip spring computation
- [ ] Elements that have entered but moved off-camera still compute correctly for smooth exit

## Work Log

| Date | Action | Learnings |
|------|--------|-----------|
| 2026-02-06 | Created from code review | Performance agent identified scalability concern |
