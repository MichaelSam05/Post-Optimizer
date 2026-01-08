# Setup checklist (CPSC 436C student repo)

## 1) Enable hooks (required)

```bash
git config core.hooksPath githooks
```

What this does:
- Rejects pushes with unsigned commits.
- Updates capstone/team-pointer.json when possible.

## 2) Enable commit signing (required)

Either GPG or SSH signing is acceptable; pick one and use it consistently.

### Option A: SSH signing (recommended)

```bash
git config user.name "Your Name"
git config user.email "you@ubc.ca"
git config gpg.format ssh
git config user.signingkey ~/.ssh/id_ed25519.pub
git config commit.gpgsign true
```

### Option B: GPG signing

```bash
git config user.name "Your Name"
git config user.email "you@ubc.ca"
git config user.signingkey <YOUR_GPG_KEY_ID>
git config commit.gpgsign true
```

## 3) Start your evidence index

Add one entry to evidence/index.json with command, output, timestamp, and commit hash.

## 4) AI log (expected)

Add your first entry to ai/LOG.md. If you do not use GenAI for a period, record that with a brief note and date.

## 5) Self-check (recommended)

Run the repo self-check:

```bash
python3 tools/validate_repo.py
```

Fix any errors before submitting.

## 6) Capstone team pointer (when applicable)

Choose one:
- Submodule path: capstone/team/ (optional, higher Git complexity)
- URL path: put the team repo URL in capstone/team_repo.txt

The pre-commit hook updates capstone/team-pointer.json when it can determine the current team repo SHA.

## 7) If you reorganize files

If you move required deliverables to new paths, update docs/README.md so staff can find them.
