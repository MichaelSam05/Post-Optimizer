# Evidence expectations (CPSC 436C)

Evidence is required for claims. Each major claim must include an evidence block:
- command or procedure
- output or observable result
- timestamp
- commit hash

The official evidence format for this course is evidence/index.json. Keep it current as you add evidence artifacts.

## What counts

- Clause -> Control -> Test mappings tied to a specific enforcement point.
- Red-bar tests that fail for the right reason.
- Evidence index entries that link claims to artifacts.
- Clear post-freeze change logs (design-only vs. code-only vs. evidenced).

## What does not count

- Prose-only claims without evidence.
- Tests that do not touch the enforcement point.
- Post-freeze code changes labeled as implemented without evidence.
