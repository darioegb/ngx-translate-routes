# Copilot instructions for ngx-translate-routes

This is an Angular 22 workspace (library peer floor: Angular >= 21, `@ngx-translate/core` >= 18) built with pnpm. Three projects:

- `projects/ngx-translate-routes/` — the published library. Two entry points: the root (`ngx-translate-routes`) and a secondary one at `ssr/` (`ngx-translate-routes/ssr`) for the SSR-only `withSsr()` feature.
- `projects/ngx-translate-routes-showcase/` — the single demo app (standalone components). Not published. It builds in two modes from the same code: SSR by default (`provideNgxTranslateRoutes(config, ...features, withSsr())`), and client-only with the `client` configuration (the same call without `withSsr()`), which swaps `src/app/rendering.providers.ts` for `rendering.providers.client.ts` via `fileReplacements`. Keep mode-specific providers in those two files only; everything else is shared. The docs live demo is the `client` build.
- `projects/ngx-translate-routes-e2e/` — a minimal app used only by the Playwright tests in its `tests/` folder, built in the same two modes. Add routes needed by a test here, not in the showcase (the docs and StackBlitz are generated from it).

## Architecture

- `NgxTranslateRoutesService` is the orchestrator: it listens to `Router` navigation events (`NavigationStart`/`NavigationEnd`) and to `TranslateService.onLangChange`, and mutates `router.config` directly (unshifting translated routes, restoring the wildcard route) rather than going through Angular's routing APIs. `init()` runs on the browser; `initForSsr()` additionally registers translated routes into `router.config` before the first render so server-rendered HTML already has the right URL.
- `NgxTranslateRoutesHelperService` does the actual translation work (route paths, query params) against `TranslateService`, with an in-memory `_translationCache` keyed by `lang:key` that's cleared whenever the language changes.
- `NgxTranslateRoutesStateService` abstracts where translated-path state lives: `TransferState` on the server (so it survives the SSR → browser handoff), then `localStorage` or cookies in the browser depending on the configured cache (`withCookieCache()` selects cookies).
- `NgxTranslateRoutesTitleStrategy` is registered as Angular's `TitleStrategy` and translates `<titlePrefix>.<title>` on every navigation; the service calls its `refresh()` after a language change. It reads `Router` and the helper lazily through `Injector`, because `Router` depends on `TitleStrategy` (injecting either up front is a circular dependency). `data.title` is a deprecated fallback, to be removed in v5.
- `provideNgxTranslateRoutes(config, ...features)` is the only provider. The public config holds `availableLanguages`, `routePrefix` and `onError`; everything else is a `withX()` feature (`ngx-translate-routes.features.ts`) that contributes a partial of the internal resolved config. The merged result flows through the `NGX_TRANSLATE_ROUTES_CONFIG` token on top of `DEFAULT_CONFIG`, and v3 options passed in the config throw (see `MOVED_OPTIONS`). SSR support only comes from `withSsr()` in the secondary entry point. Don't reintroduce SSR knobs into the root entry point, and add new optional behaviour as a feature, not as a config option.
- There is no `NgModule` API (removed in v4): registration is only through `provideNgxTranslateRoutes()`, which runs `init()` from `provideAppInitializer`.
- ngx-translate is read only through its public API (`getCurrentLang()`, `getFallbackLang()`, `getLangs()`, `getTranslations()`, `use()`, `reloadLang()`); `TranslateService.store` is protected and `currentLang` is a signal in v18.

## Testing

- Tests run on Vitest via `@angular/build:unit-test`, not Karma — `pnpm test:prod` runs the library's suite (`projects/ngx-translate-routes`, including `ssr/**/*.spec.ts`) with coverage.
- `pnpm build:e2e && pnpm test:e2e` runs the browser tests against the SSR and client-only builds. CI runs them in `test_e2e`, and a release needs them to pass.
- `pnpm lint` lints the library; `pnpm lint:showcase` and `pnpm test:showcase` lint and test the demo app.

## Conventions

- Conventional Commits, enforced by commitlint; `semantic-release` derives the version and changelog from them. Never hand-edit `CHANGELOG.md`, the library's `version`, or the compatibility table in `README.md`.
- `docs/` is a fully independent Docusaurus project (own `package.json`, own lockfile) — not part of the root pnpm workspace.
