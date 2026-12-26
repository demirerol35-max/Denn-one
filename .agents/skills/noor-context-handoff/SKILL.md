---
name: noor-context-handoff
description: Resume and organize Noor Al-Imene development, preserve evidence between Codex sessions, reduce repeated context reading, and plan incremental changes or GitHub CI work.
---

# Resume with a compact evidence record

1. Read `docs/noor-dev/NEXT.md`, then run `node scripts/noor-dev.mjs` in a Git checkout (or obtain equivalent HEAD/diff/CI evidence from the GitHub connector). Read the actual authorized branch head, relevant open PR or audit, and latest workflow outcomes. If another review branch contains newer work, inspect its relationship before choosing a base; never infer that an old version number is current.
2. Read only the relevant project entry points, tests and docs. Keep large SDKs, model assets and earlier logs out of the working context except for specific excerpts needed to resolve a defect.
3. Form one small deliverable with acceptance criteria. Prioritize failed checks, privacy, and blockers to private beta over unrelated features. Keep the approved visual identity, five languages and free access intact.
4. Use `node scripts/noor-dev.mjs --run` for the focused first pass when its plan is ready; use `--base HEAD^` to inspect the last commit on a clean checkout. Missing checks or unmapped changes require investigation, and focused success never replaces the full required checks. Inspect the actual GitHub workflow for each failed job; do not repeatedly rerun deterministic failures. Preserve meaningful error messages with private information redacted.
5. Refresh `docs/noor-dev/NEXT.md` after a meaningful change or blocker, recording the verified baseline (a prior commit, not a guessed new SHA). Record a short handoff in the commit message or relevant existing project document: base/commit SHA, problem, changed paths, tests and results, CI links, remaining risks, next task. Avoid repeating static project facts and large log dumps.
6. Use a fresh head check before each push. Keep each change reversible, do not force-push, and do not publish or merge a release without authorization. Report the exact commit URL to Erol.
