let originUntil = 0

export function markCatalogUpdated(now = Date.now()) { originUntil = now + 360_000 }
export function catalogNeedsOrigin(now = Date.now()) { return now < originUntil }
export function catalogRequestBase(production: boolean, origin: string, now = Date.now()) {
  return production && !catalogNeedsOrigin(now) ? '/api' : origin
}
