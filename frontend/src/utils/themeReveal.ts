export interface ThemeOrigin { x: number; y: number }
let sequence = 0

/** Reveal the new page snapshot; no duplicate DOM, scroll changes or overlay divs. */
export function revealTheme(update: () => void, origin?: ThemeOrigin): () => void {
  const root = document.documentElement
  if (!document.startViewTransition || !root.animate ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) {
    update()
    return () => {}
  }

  const x = Math.max(0, Math.min(window.innerWidth, origin?.x ?? window.innerWidth / 2))
  const y = Math.max(0, Math.min(window.innerHeight, origin?.y ?? window.innerHeight))
  const radius = Math.ceil(Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))) + 2
  const id = String(++sequence)
  let cancelled = false, applied = false
  let animation: Animation | undefined
  let transition: ViewTransition
  const clean = () => { if (root.dataset.themeReveal === id) delete root.dataset.themeReveal }
  const apply = () => { if (!cancelled && !applied) { update(); applied = true } }

  root.dataset.themeReveal = id
  try { transition = document.startViewTransition(apply) }
  catch { clean(); apply(); return () => {} }

  // Wait until both snapshots exist before animating the new theme on top.
  // https://developer.mozilla.org/en-US/docs/Web/API/ViewTransition/ready
  void transition.ready.then(async () => {
    if (cancelled) return
    animation = root.animate({
      clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`],
    }, {
      duration: 580,
      easing: 'cubic-bezier(.22, 1, .36, 1)',
      pseudoElement: '::view-transition-new(root)',
    })
    await animation.finished
  }).catch(() => {
    apply()
    transition.skipTransition()
  })
  void transition.finished.catch(() => {}).finally(clean)

  return () => {
    cancelled = true
    animation?.cancel()
    transition.skipTransition()
    clean()
  }
}
