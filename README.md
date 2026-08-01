# mch-operations-console

Minimal non-business engineering sample for the operations console of the maternal and child full-cycle health product.

## Included

- Vue 3, TypeScript and Vite official baseline
- TDesign Vue Next compatibility probe
- Pinia registration without persisted business state
- boundary scan, build, dependency audit, CI and account-level CODEOWNERS

## Explicitly excluded

There are no login or permission flows, resident/staff pages, content/tool management, health fields, real endpoints, production credentials, hospital adapters, uploads, analytics, or data samples. The single card is an engineering status shell, not an admitted operations feature.

## Commands

```bash
pnpm install --frozen-lockfile
pnpm verify:boundaries
pnpm build
```

The current technical owner is `@Char0708`; backup and independent review remain unresolved admission items. See [ownership](./docs/OWNERSHIP.md) and the [main branch target gate](./docs/BRANCH-PROTECTION.md).
