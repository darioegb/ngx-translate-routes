# Copilot instructions for ngx-translate-routes

This is an Angular 22 workspace (library peer floor: Angular >= 21, `@ngx-translate/core` >= 18) built with pnpm. Two projects:

- `projects/ngx-translate-routes/` — the published library. Two entry points: the root (`ngx-translate-routes`) and a secondary one at `ssr/` (`ngx-translate-routes/ssr`) for SSR-only route registration.
- `projects/ngx-translate-routes-showcase/` — the single demo app (standalone components). Not published. It builds in two modes from the same code: SSR by default (`provideNgxTranslateRoutesSsr()`), and client-only with the `client` configuration (`provideNgxTranslateRoutes()`), which swaps `src/app/rendering.providers.ts` for `rendering.providers.client.ts` via `fileReplacements`. Keep mode-specific providers in those two files only; everything else is shared. The docs live demo is the `client` build.

## Architecture

- `NgxTranslateRoutesService` is the orchestrator: it listens to `Router` navigation events (`NavigationStart`/`NavigationEnd`) and to `TranslateService.onLangChange`, and mutates `router.config` directly (unshifting translated routes, restoring the wildcard route) rather than going through Angular's routing APIs. `init()` runs on the browser; `initForSsr()` additionally registers translated routes into `router.config` before the first render so server-rendered HTML already has the right URL.
- `NgxTranslateRoutesHelperService` does the actual translation work (route paths, titles, query params) against `TranslateService`, with an in-memory `_translationCache` keyed by `lang:key` that's cleared whenever the language changes.
- `NgxTranslateRoutesStateService` abstracts where translated-path state lives: `TransferState` on the server (so it survives the SSR → browser handoff), then `localStorage` or cookies in the browser depending on `config.cacheMethod`.
- Config flows through the `NGX_TRANSLATE_ROUTES_CONFIG` injection token, merged with `DEFAULT_CONFIG` in `provideNgxTranslateRoutes()`. `enableSsrRouteTranslation` is rejected at runtime there (throws) since v3 — SSR support only comes from `provideNgxTranslateRoutesSsr()` in the secondary entry point, which forces that flag on. Don't reintroduce SSR config knobs into the root entry point.
- There is no `NgModule` API (removed in v4): registration is only through `provideNgxTranslateRoutes()` / `provideNgxTranslateRoutesSsr()`, which run `init()` from `provideAppInitializer`.
- ngx-translate is read only through its public API (`getCurrentLang()`, `getFallbackLang()`, `getLangs()`, `getTranslations()`, `use()`, `reloadLang()`); `TranslateService.store` is protected and `currentLang` is a signal in v18.

## Testing

- Tests run on Vitest via `@angular/build:unit-test`, not Karma — `pnpm test:prod` runs the library's suite (`projects/ngx-translate-routes`, including `ssr/**/*.spec.ts`) with coverage.
- `pnpm lint` lints the library; `pnpm lint:showcase` and `pnpm test:showcase` lint and test the demo app.

## Conventions

- Conventional Commits, enforced by commitlint; `semantic-release` derives the version and changelog from them. Never hand-edit `CHANGELOG.md`, the library's `version`, or the compatibility table in `README.md`.
- `docs/` is a fully independent Docusaurus project (own `package.json`, own lockfile) — not part of the root pnpm workspace.
