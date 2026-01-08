# Quickstart (CPSC 436C student repo)

Goal: get a signed commit and a first evidence block on day one.

## 1) Enable hooks

```bash
git config core.hooksPath githooks
```

## 2) Configure signing (SSH recommended)

```bash
git config user.name "Your Name"
git config user.email "you@ubc.ca"
git config gpg.format ssh
git config user.signingkey ~/.ssh/id_ed25519.pub
git config commit.gpgsign true
```

## 3) Add your first evidence block

Edit evidence/index.json and replace the example entry with your own evidence block.

## 4) Add your first AI log entry

Edit ai/LOG.md with one short entry. If you did not use GenAI, record that with a brief note and date.

## 5) Self-check

```bash
python3 tools/validate_repo.py
```

## 6) Commit and push

```bash
git add -A
git commit -S -m "Initialize repo and evidence"
git log --show-signature -1
```

Push and confirm the commit shows as Verified in GitHub.
