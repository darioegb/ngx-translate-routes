# Guide for coding agents

Read [CONTRIBUTING.md](CONTRIBUTING.md) first: setup, commands, commit format and releases are there. This file has what else to know when changing the code.

## Projects

| Path                                     | What it is                                                                                           |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `projects/ngx-translate-routes`          | The library                                                                                          |
| `projects/ngx-translate-routes-showcase` | Demo app. It also feeds the live demo and the StackBlitz of the docs, so do not add test cases to it |
| `projects/ngx-translate-routes-e2e`      | App made only for the browser tests. Add routes and translations for new cases here                  |
| `docs`                                   | Docusaurus site, English and Spanish                                                                 |

## Library

- New optional behaviour is a `withX()` feature, not an option of the config. One that is not used must stay out of the bundle: when a feature has its own service, the rest of the library reaches it through an `InjectionToken` (see `withSeoLinks()`).
- Export what is public in `public-api.ts`. Removing or changing it is a breaking change.
- Everything has to work with SSR, client-only and zoneless apps. Use `DOCUMENT`, `Location` and `PlatformLocation`, never `window` or `document` directly.
- On the server, async work started by a navigation needs `PendingTasks`, or the page can be sent before it ends.
- Report errors to `onError`, or to `console.error` when it is not set. A failing translation must not stop the app from booting.
- The value of a route param is data: never translate it, even if it reads like a translation key.
- Every URL goes through `NgxTranslateRoutesUrlSerializer`, which the router calls synchronously. What has to be loaded first belongs in `NgxTranslateRoutesUrlLoaderService`. What it writes it must be able to read back.
- `router.url`, guards and router events have the translated URL. Use `originalUrl` for the route.
- Compare URL segments decoded (`compañía`), and write them encoded.

## Tests

- A bug fix comes with a test that fails without it.
- Prefer tests with the real router and location (`ngx-translate-routes.navigation.spec.ts`) to mocks of the library's own services.
- A change in how URLs are read or written also needs a browser test. They run against the SSR and the client-only build. For SSR, check the HTML the server sends too: the browser can hide a wrong page by correcting it afterwards.
- `it.each` does not work in this setup, use a `for` loop.

## Docs

- Update the docs in the same PR as the feature: `docs/docs`, its Spanish version in `docs/i18n/es/docusaurus-plugin-content-docs/current`, and `README.md`. A new page also goes in `docs/sidebars.ts`.
- Say since which version a new feature is available, in a box under its heading:

  ```md
  :::info
  `withSeoLinks()` is available since **v4.2.0**.
  :::
  ```

  In Spanish, `` `withSeoLinks()` está disponible desde **v4.2.0**. ``. In `README.md`, use a `> [!NOTE]`. The version is the next minor of the one in `projects/ngx-translate-routes/package.json`.

- `docs/versioned_docs` is for older major versions. New features do not go there.
- Document the limits of a feature, not only how to enable it.

## Commits and pull requests

- Body lines of a commit message have at most 100 characters.
- Put a fix and a feature in separate commits, the changelog lists each one.
- One subject per PR, from a branch of an updated `main`.
- Publishing happens when a PR is merged. Do not merge, tag or publish.
