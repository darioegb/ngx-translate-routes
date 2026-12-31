import { Injectable, Injector, inject } from '@angular/core'
import {
  DefaultUrlSerializer,
  PRIMARY_OUTLET,
  Params,
  Route,
  Router,
  UrlSegment,
  UrlSegmentGroup,
  UrlSerializer,
  UrlTree,
} from '@angular/router'
import { TranslateService } from '@ngx-translate/core'
import { NGX_TRANSLATE_ROUTES_CONFIG } from './ngx-translate-routes.token'

/** A way to read the segments of a URL: as written, or in a language. */
interface Reading {
  lang: string | null
  /** Whether a segment is how a part of a route path is written. */
  matches(
    part: string,
    segment: string,
    index: number,
    firstPart: string,
  ): boolean
  /** The part a segment stands for, when the route config does not tell. */
  original(segment: string, index: number, firstPart: string): string
}

interface RouteMatch {
  route: Route
  /** The path as the route config writes it, with the values of the params. */
  path: string[]
  params: boolean[]
  skipTranslation: boolean
  /** The children of `route` are lazy and not loaded yet, `path` ends before them. */
  isPartial: boolean
}

export interface ResolvedUrl {
  /** The tree of the original route, what the router works with. */
  tree: UrlTree
  /** The language of the URL. `null` when it is written as the original route. */
  language: string | null
  /** The language comes from the URL prefix. */
  hasPrefix: boolean
  /** Some part of the path was recognised, besides the values of params. */
  isKnown: boolean
  /** The lazy route whose children have to be loaded to know the rest of the path. */
  lazyRoute: Route | null
}

/**
 * The router only knows the original routes, and this is where
 * they turn into translated URLs and back. Both ways go by the route config, so the value of a
 * param is never taken for a part of the route.
 */
@Injectable()
export class NgxTranslateRoutesUrlSerializer implements UrlSerializer {
  // `Router` depends on `UrlSerializer`, and a translation loader can depend on `Router`.
  private readonly injector = inject(Injector)
  private readonly config = inject(NGX_TRANSLATE_ROUTES_CONFIG)
  private readonly base = new DefaultUrlSerializer()
  private readonly lazyChildren = new WeakMap<Route, Route[]>()

  private get translate(): TranslateService {
    return this.injector.get(TranslateService)
  }

  private get routes(): Route[] {
    return this.injector.get(Router).config
  }

  /** Signals, so a `routerLink` updates its `href` when the language changes. */
  get currentLang(): string | null {
    return this.translate.currentLang() ?? this.translate.fallbackLang()
  }

  parse(url: string): UrlTree {
    return this.resolve(url).tree
  }

  serialize(tree: UrlTree): string {
    return this.serializeFor(tree, this.currentLang)
  }

  /** Makes the children of a lazy route known before the router loads them. */
  setLazyChildren(route: Route, children: Route[]): void {
    this.lazyChildren.set(route, children)
  }

  serializeFor(tree: UrlTree, lang: string | null): string {
    const segments = primarySegments(tree)
    if (!lang) return this.base.serialize(tree)

    const match = this.match(this.routes, segments, AS_WRITTEN)
    if (match?.skipTranslation) return this.base.serialize(tree)

    const path = segments.map((segment, index) =>
      !match || match.params[index]
        ? segment
        : this.translatePart(lang, segment, index, segments[0]),
    )
    const queryParams = this.renameQueryParams(
      tree.queryParams,
      this.queryParamNames(lang, segments.at(-1)),
    )
    const translated = withPath(tree, path, queryParams)
    return this.base.serialize(
      this.needsPrefix(lang) ? prepend(translated, lang) : translated,
    )
  }

  resolve(url: string): ResolvedUrl {
    const tree = this.base.parse(url)
    const all = primarySegments(tree)
    const prefix = this.languages().find(
      (lang) => lang.toLowerCase() === all[0]?.toLowerCase(),
    )
    const segments = prefix ? all.slice(1) : all

    // With a prefix, a translation goes before a route that is called the same. Without one the
    // URL can come from the app (`navigateByUrl('/home')`), so the original route goes first.
    const readings: Reading[] = prefix
      ? [this.reading(prefix, false), this.reading(prefix, true)]
      : [
          AS_WRITTEN,
          ...this.languages().map((lang) => this.reading(lang, true)),
        ]

    let best: {
      lang: string | null
      path: string[]
      match: RouteMatch
      score: number
    } | null = null
    for (const reading of readings) {
      const match = this.match(this.routes, segments, reading)
      if (!match) continue

      const known = match.path.length
      const rest = segments.slice(known)
      const original = rest.map((segment, i) =>
        reading.original(segment, known + i, match.path[0]),
      )
      const score =
        match.params.filter((isParam) => !isParam).length +
        original.filter((part, i) => part !== rest[i]).length
      if (!best || score > best.score) {
        best = {
          lang: reading.lang,
          path: [...match.path, ...original],
          match,
          score,
        }
      }
    }

    const language = prefix ?? best?.lang ?? null
    const path = best?.path ?? segments
    const names = Object.fromEntries(
      Object.entries(
        language ? this.queryParamNames(language, path.at(-1)) : {},
      ).map(([name, translated]) => [translated, name]),
    )

    return {
      tree: withPath(
        prefix ? withoutFirst(tree) : tree,
        path,
        this.renameQueryParams(tree.queryParams, names),
      ),
      language,
      hasPrefix: prefix !== undefined,
      isKnown: segments.length === 0 || (best?.score ?? 0) > 0,
      lazyRoute:
        best?.match.isPartial && best.match.route.loadChildren
          ? best.match.route
          : null,
    }
  }

  /** The current language goes first, it wins when several translate a route the same way. */
  private languages(): string[] {
    return [
      ...new Set([
        ...(this.currentLang ? [this.currentLang] : []),
        ...this.config.availableLanguages,
        ...this.translate.getLangs(),
      ]),
    ]
  }

  private reading(lang: string, acceptsOriginal: boolean): Reading {
    return {
      lang,
      matches: (part, segment, index, firstPart) =>
        (acceptsOriginal && part === segment) ||
        this.translatePart(lang, part, index, firstPart) === segment,
      original: (segment, index, firstPart) =>
        this.originalPart(lang, segment, index, firstPart),
    }
  }

  /**
   * Finds the route of a path. One that is only known in part, because its children are lazy,
   * is the answer when no other matches, and `**` the last one.
   */
  private match(
    routes: Route[],
    segments: string[],
    reading: Reading,
    offset = 0,
    firstPart = '',
  ): RouteMatch | null {
    let partial: RouteMatch | null = null
    let wildcard: RouteMatch | null = null

    for (const route of routes) {
      const match = this.matchRoute(route, segments, reading, offset, firstPart)
      if (!match) continue

      // One that comes from the children of the route is already the best of them.
      const isOwn = match.route === route
      if (isOwn && match.isPartial) partial ??= match
      else if (isOwn && route.path === '**') wildcard ??= match
      else return match
    }
    return partial ?? wildcard
  }

  private matchRoute(
    route: Route,
    segments: string[],
    reading: Reading,
    offset: number,
    firstPart: string,
  ): RouteMatch | null {
    if (route.outlet && route.outlet !== PRIMARY_OUTLET) return null

    const start = matchStart(route, segments, reading, offset, firstPart)
    if (!start) return null

    const own: RouteMatch = {
      ...start,
      route,
      skipTranslation: route.data?.['skipTranslation'] === true,
      isPartial: false,
    }
    const consumed = start.path.length
    const rest = segments.slice(consumed)
    const children = this.childrenOf(route)
    if (children) {
      const first = firstPart || (start.path[0] ?? '')
      const child = this.match(
        children,
        rest,
        reading,
        offset + consumed,
        first,
      )
      if (child) return withParent(own, child)
    }
    if (!rest.length) return own
    return route.loadChildren && !children ? { ...own, isPartial: true } : null
  }

  private childrenOf(route: Route): Route[] | undefined {
    // The router keeps the lazy routes it loaded here, there is no public way to read them.
    const loaded = (route as { _loadedRoutes?: Route[] })._loadedRoutes
    return route.children ?? loaded ?? this.lazyChildren.get(route)
  }

  private section(lang: string): Record<string, unknown> {
    let section: unknown = this.translate.getTranslations(lang)
    for (const key of this.config.routePrefix.split('.')) {
      section = asObject(section)?.[key]
    }
    return asObject(section) ?? {}
  }

  /** What a part of a route path is called in a language, itself when it has no translation. */
  private translatePart(
    lang: string,
    part: string,
    index: number,
    firstPart: string,
  ): string {
    const { routesUsingStrategy, routeTranslationStrategy } = this.config
    if (routeTranslationStrategy && routesUsingStrategy.includes(part)) {
      return routeTranslationStrategy(part)
    }
    if (index === 1 && part !== 'root' && part !== 'params') {
      const nested = asObject(this.section(lang)[firstPart])?.[part]
      if (nested && typeof nested === 'string') return nested
    }
    for (const language of [lang, ...this.translate.getFallbackLangs()]) {
      const value = this.section(language)[part]
      if (value === undefined) continue
      const nested = asObject(value)
      const text = nested
        ? (nested[this.config.routeSuffixesWithQueryParams.route] ??
          nested['root'])
        : value
      return text && typeof text === 'string' ? text : part
    }
    return part
  }

  /** The opposite of `translatePart()`, for the routes that are not known yet. */
  private originalPart(
    lang: string,
    segment: string,
    index: number,
    firstPart: string,
  ): string {
    const parts = [lang, ...this.translate.getFallbackLangs()].flatMap(
      (language) => {
        const section = this.section(language)
        const nested = index === 1 ? asObject(section[firstPart]) : undefined
        return [...Object.keys(nested ?? {}), ...Object.keys(section)]
      },
    )
    return (
      parts.find(
        (part) => this.translatePart(lang, part, index, firstPart) === segment,
      ) ?? segment
    )
  }

  /** The translated names of the query params of a page, by their original one. */
  private queryParamNames(
    lang: string,
    lastPart: string | undefined,
  ): Record<string, string> {
    if (
      !lastPart ||
      !this.config.enableQueryParamsTranslate ||
      lang === this.translate.fallbackLang()
    ) {
      return {}
    }
    const names: Record<string, string> = {}
    for (const language of [...this.translate.getFallbackLangs(), lang]) {
      const params = asObject(
        asObject(this.section(language)[lastPart])?.[
          this.config.routeSuffixesWithQueryParams.params
        ],
      )
      for (const [name, value] of Object.entries(params ?? {})) {
        if (value && typeof value === 'string') names[name] = value
      }
    }
    return names
  }

  private renameQueryParams(
    queryParams: Params,
    names: Record<string, string>,
  ): Params {
    return Object.fromEntries(
      Object.entries(queryParams).map(([name, value]) => [
        Object.hasOwn(names, name) ? names[name] : name,
        value,
      ]),
    )
  }

  private needsPrefix(lang: string): boolean {
    const { enableLanguageInPath, includeDefaultLanguageInPath } = this.config
    return (
      enableLanguageInPath &&
      (includeDefaultLanguageInPath || lang !== this.translate.fallbackLang())
    )
  }
}

const AS_WRITTEN: Reading = {
  lang: null,
  matches: (part, segment) => part === segment,
  original: (segment) => segment,
}

type PathMatch = Pick<RouteMatch, 'path' | 'params'>

/** Matches the part of a path that belongs to the route itself, without its children. */
function matchStart(
  route: Route,
  segments: string[],
  reading: Reading,
  offset: number,
  firstPart: string,
): PathMatch | null {
  // Nothing is known about this path, it stays as it is.
  if (route.path === '**') {
    return { path: segments, params: segments.map(() => true) }
  }
  return route.matcher
    ? matchWithMatcher(route, segments, reading, offset, firstPart)
    : matchWithPath(route, segments, reading, offset, firstPart)
}

function matchWithPath(
  route: Route,
  segments: string[],
  reading: Reading,
  offset: number,
  firstPart: string,
): PathMatch | null {
  const pattern = route.path?.split('/').filter(Boolean) ?? []
  if (pattern.length > segments.length) return null

  const first = firstPart || (pattern[0] ?? '')
  const params = pattern.map((part) => part.startsWith(':'))
  const isMatch = pattern.every(
    (part, i) =>
      params[i] || reading.matches(part, segments[i], offset + i, first),
  )
  return isMatch
    ? {
        path: pattern.map((part, i) => (params[i] ? segments[i] : part)),
        params,
      }
    : null
}

/** A `matcher` expects the original path, and tells which segments are params. */
function matchWithMatcher(
  route: Route,
  segments: string[],
  reading: Reading,
  offset: number,
  firstPart: string,
): PathMatch | null {
  const first = firstPart || reading.original(segments[0] ?? '', 0, '')
  const original = segments.map(
    (segment, i) =>
      new UrlSegment(reading.original(segment, offset + i, first), {}),
  )
  const result = route.matcher!(
    original,
    new UrlSegmentGroup(original, {}),
    route,
  )
  if (!result) return null

  const values = Object.values(result.posParams ?? {})
  const params = result.consumed.map((segment) => values.includes(segment))
  return {
    path: params.map((isParam, i) =>
      isParam ? segments[i] : original[i].path,
    ),
    params,
  }
}

function withParent(parent: RouteMatch, child: RouteMatch): RouteMatch {
  // The router hands down the `data` of a route with no path or no component.
  const { route } = parent
  const inherits =
    !parent.path.length || !(route.component || route.loadComponent)
  return {
    ...child,
    path: [...parent.path, ...child.path],
    params: [...parent.params, ...child.params],
    skipTranslation:
      child.skipTranslation || (inherits && parent.skipTranslation),
  }
}

function asObject(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : undefined
}

function primarySegments(tree: UrlTree): string[] {
  const segments: string[] = []
  let group: UrlSegmentGroup | undefined = tree.root.children[PRIMARY_OUTLET]
  while (group) {
    segments.push(...group.segments.map(({ path }) => path))
    group = group.children[PRIMARY_OUTLET]
  }
  return segments
}

/** A copy of the tree with other primary segments. Matrix params and other outlets are kept. */
function withPath(tree: UrlTree, path: string[], queryParams: Params): UrlTree {
  let index = 0
  const copy = (
    group: UrlSegmentGroup,
    isPrimary: boolean,
  ): UrlSegmentGroup => {
    const segments = group.segments.map(
      ({ path: original, parameters }) =>
        new UrlSegment(isPrimary ? path[index++] : original, parameters),
    )
    return new UrlSegmentGroup(
      segments,
      Object.fromEntries(
        Object.entries(group.children).map(([outlet, child]) => [
          outlet,
          copy(child, isPrimary && outlet === PRIMARY_OUTLET),
        ]),
      ),
    )
  }
  return new UrlTree(copy(tree.root, true), queryParams, tree.fragment)
}

function prepend(tree: UrlTree, segment: string): UrlTree {
  const { [PRIMARY_OUTLET]: primary, ...others } = tree.root.children
  const root = new UrlSegmentGroup([], {
    [PRIMARY_OUTLET]: new UrlSegmentGroup(
      [new UrlSegment(segment, {}), ...(primary?.segments ?? [])],
      primary?.children ?? {},
    ),
    ...others,
  })
  return new UrlTree(root, tree.queryParams, tree.fragment)
}

function withoutFirst(tree: UrlTree): UrlTree {
  const { [PRIMARY_OUTLET]: primary, ...others } = tree.root.children
  const segments = primary.segments.slice(1)
  const root = new UrlSegmentGroup(
    [],
    segments.length || primary.hasChildren()
      ? {
          [PRIMARY_OUTLET]: new UrlSegmentGroup(segments, primary.children),
          ...others,
        }
      : others,
  )
  return new UrlTree(root, tree.queryParams, tree.fragment)
}
