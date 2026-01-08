#!/usr/bin/env python3
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
from pathlib import Path

REQUIRED_PATHS = [
    "README.md",
    "SETUP.md",
    "QUICKSTART.md",
    "docs/README.md",
    "evidence/index.json",
    "githooks/pre-commit",
    "githooks/pre-push",
]

EXPECTED_DELIVERABLE_PATHS = [
    "ai/LOG.md",
    "docs/claims.md",
    "docs/cct_v1.md",
    "docs/cct_v2.md",
    "docs/ethics_ledger_v1.md",
    "docs/evidence_plan.md",
    "docs/proposal.md",
    "docs/constraint_flip.md",
    "docs/redbar_expected_failure.md",
    "docs/weekly_reflections.md",
    "tests/redbar/README.md",
    "capstone/team_repo.txt",
    "capstone/team-pointer.json",
]

EVIDENCE_REQUIRED_FIELDS = [
    "id",
    "claim",
    "enforcement_point",
    "command",
    "output",
    "timestamp",
    "commit",
]

PLACEHOLDER_VALUES = {"abc1234", "TODO", "todo", "TBD", "tbd"}


def run_git(args: list[str], root: Path) -> tuple[bool, str]:
    try:
        out = subprocess.check_output(["git", *args], cwd=root, text=True, stderr=subprocess.STDOUT).strip()
        return True, out
    except (subprocess.CalledProcessError, FileNotFoundError) as exc:
        return False, str(exc)


def check_required_paths(root: Path) -> list[str]:
    errors: list[str] = []
    for rel in REQUIRED_PATHS:
        if not (root / rel).exists():
            errors.append(f"missing required path: {rel}")
    return errors


def check_expected_deliverables(root: Path) -> list[str]:
    warnings: list[str] = []
    for rel in EXPECTED_DELIVERABLE_PATHS:
        if not (root / rel).exists():
            warnings.append(
                f"missing expected deliverable path: {rel} (document the new location in README.md or docs/README.md)"
            )
    return warnings


def check_evidence_index(path: Path) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        errors.append("missing evidence/index.json")
        return errors, warnings
    except json.JSONDecodeError as exc:
        errors.append(f"evidence/index.json is not valid JSON: {exc}")
        return errors, warnings

    if not isinstance(data, dict):
        errors.append("evidence/index.json must be a JSON object")
        return errors, warnings

    evidence = data.get("evidence")
    if not isinstance(evidence, list):
        errors.append("evidence/index.json must contain an 'evidence' list")
        return errors, warnings

    if not evidence:
        errors.append("evidence/index.json has no entries")
        return errors, warnings

    for i, entry in enumerate(evidence, start=1):
        if not isinstance(entry, dict):
            errors.append(f"evidence entry {i} is not an object")
            continue
        missing = [k for k in EVIDENCE_REQUIRED_FIELDS if k not in entry]
        if missing:
            errors.append(f"evidence entry {i} missing fields: {', '.join(missing)}")
        for key in EVIDENCE_REQUIRED_FIELDS:
            val = entry.get(key)
            if isinstance(val, str) and val.strip() in PLACEHOLDER_VALUES:
                warnings.append(f"evidence entry {i} uses placeholder value for {key}")

    return errors, warnings


def check_hooks_executable(root: Path) -> list[str]:
    warnings: list[str] = []
    for hook in ("githooks/pre-commit", "githooks/pre-push"):
        path = root / hook
        if path.exists() and not os.access(path, os.X_OK):
            warnings.append(f"hook not executable: {hook}")
    return warnings


def check_git_state(root: Path) -> list[str]:
    warnings: list[str] = []

    ok, out = run_git(["rev-parse", "--is-inside-work-tree"], root)
    if not ok or out.strip().lower() != "true":
        warnings.append("not inside a git repository; git checks skipped")
        return warnings

    ok, hooks = run_git(["config", "--get", "core.hooksPath"], root)
    if not ok or hooks.strip() != "githooks":
        warnings.append("core.hooksPath is not set to githooks")

    ok, head = run_git(["rev-parse", "--verify", "HEAD"], root)
    if not ok:
        warnings.append("no commits yet; signed-commit check skipped")
        return warnings

    ok, cat = run_git(["cat-file", "-p", head.strip()], root)
    if ok and "gpgsig" not in cat:
        warnings.append("HEAD commit is not signed; use git commit -S")

    return warnings


def main() -> int:
    ap = argparse.ArgumentParser(description="Validate CPSC 436C repo structure and evidence index.")
    ap.add_argument("--root", default=".", help="Repo root (default: current directory)")
    args = ap.parse_args()

    root = Path(args.root).resolve()

    errors = check_required_paths(root)
    evidence_errors, evidence_warnings = check_evidence_index(root / "evidence/index.json")
    errors.extend(evidence_errors)

    warnings: list[str] = []
    warnings.extend(evidence_warnings)
    warnings.extend(check_hooks_executable(root))
    warnings.extend(check_git_state(root))
    warnings.extend(check_expected_deliverables(root))

    if errors:
        print("FAIL")
        for err in errors:
            print(f"- {err}")
    else:
        print("OK")

    if warnings:
        print("WARN")
        for warn in warnings:
            print(f"- {warn}")

    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
