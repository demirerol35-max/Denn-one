# Noor Al-Imene — Claude Code collaboration

Read `AGENTS.md` and `docs/noor-dev/NEXT.md` first. The project is free, the existing logo/design, five languages, pinned references and speech models must remain unchanged unless Erol explicitly requests otherwise.

The authorized development reference is `review/noor-live-mushaf-v315`. Check the actual SHA and CI before doing work. Claude is initially an independent **read-only reviewer**, not a second writer to that branch. Do not write, push, merge, publish, run production requests, alter CI secrets, or use live user data. If Erol explicitly authorizes implementation, create a separate `review/claude-<topic>` branch from the verified reference and propose a reviewed patch; never write to main or the signing branch.

Read only the relevant source files and existing tests. See `docs/noor-dev/CLAUDE-REVIEW.md` for the first bounded task and report contract. Use the pinned Cloudflare skill only after `node scripts/verify-security-audit-skill.mjs` in a trusted checkout; no full audit, external tools or additional agent invocations without an agreed scope and budget. Never request user credentials or audio, and keep findings private.

Report the exact audited commit, evidence (file and line, actual control path, reproducible test plan), severity, uncertainties and recommended minimal correction. A simulated test is not a real-device or live-backend validation. Keep religious answers and model quality claims evidence-based.
