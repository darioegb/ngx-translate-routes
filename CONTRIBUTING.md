# Contributing

## Setup

```bash
nvm use          # Node version pinned in .nvmrc
pnpm install      # frozen lockfile is enforced in CI
pnpm start        # serves the showcase with SSR
pnpm start:client # serves the showcase client-only (no SSR)
```

## Making changes

- Library source lives in `projects/ngx-translate-routes/`. One demo app exercises it, `projects/ngx-translate-routes-showcase/`, in two modes from the same code: SSR (`pnpm start`) and client-only (`pnpm start:client`). The only difference between them is `src/app/rendering.providers.ts`, which the `client` build configuration swaps for `rendering.providers.client.ts`.
- Run `pnpm test:prod` before pushing — it runs the library's Vitest suite with coverage.
- Run `pnpm lint` (library), `pnpm lint:showcase` and `pnpm test:showcase` (demo app), and `pnpm format` (or let `lint-staged` do it on commit).
- Run `pnpm build:e2e && pnpm test:e2e` for changes in how URLs are resolved or written. It runs `projects/ngx-translate-routes-e2e/`, a small app made only for the tests, in Chromium against an SSR and a client-only build. The first time, install the browser with `pnpm exec playwright install chromium`.
- Documentation site source lives in `docs/` and is a fully independent pnpm project (its own lockfile). `pnpm docs:start` runs it locally.
- A new feature needs its docs in English and Spanish, with an `:::info` box under its heading that says since which version it is available (see `docs/docs/guides/seo.md`). A `feat:` commit is released as the next minor.

## Commits

Commit messages must follow [Conventional Commits](https://www.conventionalcommits.org/) — this is enforced by commitlint on every commit (`.husky/commit-msg`) and drives `semantic-release`'s version bump:

- `fix:` → patch
- `feat:` → minor
- `feat!:` / a `BREAKING CHANGE:` footer → major

Don't hand-edit `CHANGELOG.md`, the library's `version` field, or the compatibility table in `README.md` — `semantic-release` and its `scripts/*.mjs` hooks generate all of that from your commit messages.

## Branches

`main` is the released, stable line (`latest` on npm) and where `semantic-release` publishes from. Open PRs against it directly.

`next` has the next major version. Merging into it publishes a prerelease (`5.0.0-next.1`, `npm install ngx-translate-routes@next`), and merging it into `main` publishes the stable one.

## Pull requests

CI (`test_lint`, `test_unit`, `test_e2e`, SonarCloud) must pass. Please don't use `--no-verify` to skip local hooks — if a hook is genuinely wrong, fix the hook instead.
