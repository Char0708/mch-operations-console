# Contributing

This repository is currently limited to a minimal, non-business engineering sample.

1. Create changes on a branch and keep `main` releasable.
2. Run `pnpm verify:boundaries` and `pnpm build` before proposing a change.
3. Do not add login, permissions, resident/staff pages, medical fields, production adapters, or other business routes before the corresponding DG2 slice is approved.
4. Review lockfile, license and dependency-security changes deliberately.
5. A green build proves engineering compatibility only; it does not authorize production data or operations.
