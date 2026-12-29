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

/** `decodeSegment()` for every segment of a path. */
export function decodePath(path: string): string {
  return path.split('/').map(decodeSegment).join('/')
}
