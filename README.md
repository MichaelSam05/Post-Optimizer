# CPSC 436C - Student work repo

This repository is the single locus of truth for your course work artifacts: designs, evidence, reflections, and capstone contributions.

## Required: signed commits

All commits that you push must be signed (git commit -S). GPG or SSH signing is acceptable.

This repo ships with git hooks that reject unsigned pushes and maintain the capstone team pointer.

## Evidence first

Evidence is required for claims. Use:
- evidence/index.json as the manifest of evidence blocks (command, output, timestamp, commit).
- evidence/ for receipts, logs, screenshots, and outputs.

## GenAI use

Generative AI is strongly encouraged. If you choose not to use it for a period, record that in ai/LOG.md with a brief note and date.

## Capstone team work

Team work lives in a separate team repo. This repo records your current team HEAD as part of your evidence chain:
- Use capstone/team/ as a submodule (optional), or
- Put the team repo URL in capstone/team_repo.txt.

The pre-commit hook attempts to update capstone/team-pointer.json automatically.

## Setup (required)

1. Enable hooks:
   - git config core.hooksPath githooks
2. Make sure your commits are signed.
3. Add your first evidence block to evidence/index.json.

See QUICKSTART.md for a short path, or SETUP.md for details.

## Directory map

- ai/ - GenAI interaction log(s)
- docs/ - claims, CCT, ethics ledger, proposal, evidence plan, reflections (see docs/README.md)
- capstone/ - individual capstone work + team pointer
- evidence/ - receipts and evidence index
- tools/ - repo self-check tools
- tests/redbar/ - red-bar tests tied to enforcement points
- githooks/ - hooks enforcing signed-push + team pointer update
