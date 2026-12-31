# Copilot instructions for ngx-translate-routes

This is an Angular 22 workspace (library peer floor: Angular >= 22, `@ngx-translate/core` >= 18) built with pnpm. Three projects:

- `projects/ngx-translate-routes/` — the published library. The `ssr/` entry point (`ngx-translate-routes/ssr`) and `withCookieCache()` are deprecated, do nothing, and go in v6.
- `projects/ngx-translate-routes-showcase/` — the single demo app (standalone components). Not published. It builds in two modes from the same code: SSR with hydration by default, and client-only with the `client` configuration, which swaps `src/app/rendering.providers.ts` for `rendering.providers.client.ts` via `fileReplacements`. Keep mode-specific providers in those two files only; everything else is shared. The docs live demo is the `client` build.
- `projects/ngx-translate-routes-e2e/` — a minimal app used only by the Playwright tests in its `tests/` folder, built in the same two modes. Add routes needed by a test here, not in the showcase (the docs and StackBlitz are generated from it).

## Architecture

- `NgxTranslateRoutesUrlSerializer` is Angular's `UrlSerializer`. The router only knows the original routes; `serialize()` writes a `UrlTree` in the current language and `parse()` reads a translated URL back. Both go by the route config, so a param value is never taken for a route. It is synchronous, and gets `Router` and `TranslateService` lazily through `Injector` because `Router` depends on it.
- `NgxTranslateRoutesUrlLoaderService` loads the languages and lazy routes needed to read a URL.
- `NgxTranslateRoutesService` runs `init()` before the initial navigation (browser and server alike), then keeps language, URL and title in step on navigations, back/forward and language changes. Its public API is `originalUrl`, `getOriginalUrl()`, `translateUrl()` and `languageChange$`.
- `NgxTranslateRoutesTitleStrategy` is registered as Angular's `TitleStrategy` and translates `<titlePrefix>.<title>` on every navigation; the service calls its `refresh()` after a language change.
- `provideNgxTranslateRoutes(config, ...features)` is the only provider. The public config holds `availableLanguages`, `routePrefix` and `onError`; everything else is a `withX()` feature (`ngx-translate-routes.features.ts`) that contributes a partial of the internal resolved config. The merged result flows through the `NGX_TRANSLATE_ROUTES_CONFIG` token on top of `DEFAULT_CONFIG`, and removed options passed in the config throw (see `MOVED_OPTIONS`). Add new optional behaviour as a feature, not as a config option.
- There is no `NgModule` API (removed in v4): registration is only through `provideNgxTranslateRoutes()`, which runs `init()` from `provideAppInitializer`.
- ngx-translate is read only through its public API (`getCurrentLang()`, `getFallbackLang()`, `getLangs()`, `getTranslations()`, `use()`, `reloadLang()`); `TranslateService.store` is protected and `currentLang` is a signal in v18.

## Testing

- Tests run on Vitest via `@angular/build:unit-test`, not Karma — `pnpm test:prod` runs the library's suite (`projects/ngx-translate-routes`, including `ssr/**/*.spec.ts`) with coverage.
- `pnpm build:e2e && pnpm test:e2e` runs the browser tests against the SSR and client-only builds. CI runs them in `test_e2e`, and a release needs them to pass.
- `pnpm lint` lints the library; `pnpm lint:showcase` and `pnpm test:showcase` lint and test the demo app.

## Conventions

- Conventional Commits, enforced by commitlint; `semantic-release` derives the version and changelog from them. Never hand-edit `CHANGELOG.md`, the library's `version`, or the compatibility table in `README.md`.
- `docs/` is a fully independent Docusaurus project (own `package.json`, own lockfile) — not part of the root pnpm workspace.
