import { Route } from '@angular/router'

/**
 * Decodes a URL segment to compare it with route paths and translations, which are written
 * as plain text (`compañía`, not `compa%C3%B1%C3%ADa`). One that is malformed, or that would
 * turn into several segments (`a%2Fb`), is returned as it came.
 */
export function decodeSegment(segment: string): string {
  try {
    const decoded = decodeURIComponent(segment)
    return decoded.includes('/') ? segment : decoded
  } catch {
    return segment
  }
}

/**
 * Tells which segments of a path are values of route params, going by the route config.
 * `null` when no route matches. The children of a lazy route are not known here, so for
 * one only its own segments are told.
 */
export function findParamSegments(
  routes: Route[],
  segments: string[],
): boolean[] | null {
  for (const route of routes) {
    if (route.path === undefined || route.path === '**') continue

    const pattern = route.path.split('/').filter(Boolean)
    const matches =
      pattern.length <= segments.length &&
      pattern.every(
        (part, i) =>
          part.startsWith(':') || part === decodeSegment(segments[i]),
      )
    if (!matches) continue

    const params = pattern.map((part) => part.startsWith(':'))
    const rest = segments.slice(pattern.length)
    if (!rest.length || route.loadChildren) return params

    const inChildren = findParamSegments(route.children ?? [], rest)
    if (inChildren) return [...params, ...inChildren]
  }
  return null
}

/** `decodeSegment()` for every segment of a path. */
export function decodePath(path: string): string {
  return path.split('/').map(decodeSegment).join('/')
}
