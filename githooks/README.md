# Git hooks (CPSC 436C template)

Enable hooks:

```bash
git config core.hooksPath githooks
```

Hooks provided:
- pre-commit: updates capstone/team-pointer.json when possible.
- pre-push: rejects pushes that include unsigned commits.
