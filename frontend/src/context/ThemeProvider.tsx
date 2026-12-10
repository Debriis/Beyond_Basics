import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { ThemeContext } from './useTheme'
import { storedTheme, themeFromEvent, themeStorageKey } from '../utils/theme'
import type { Theme } from '../utils/theme'
import { revealTheme } from '../utils/themeReveal'
import type { ThemeOrigin } from '../utils/themeReveal'
export function ThemeProvider({children}: {children: ReactNode}) {
  const [theme, setTheme] = useState(() => {
    try { return storedTheme(window.localStorage) } catch { return storedTheme(null) }
  })
  const desiredTheme = useRef(theme)
  const cancelReveal = useRef<(() => void) | null>(null)
  const applyTheme = (next: Theme) => {
    flushSync(() => {
      document.documentElement.dataset.theme = next
      setTheme(next)
    })
  }
  const toggleTheme = (origin?: ThemeOrigin) => {
    const next = desiredTheme.current === 'dark' ? 'light' : 'dark'
    desiredTheme.current = next
    cancelReveal.current?.()
    if (document.documentElement.dataset.theme === next) {
      applyTheme(next)
      cancelReveal.current = null
    } else {
      cancelReveal.current = revealTheme(() => applyTheme(next), origin)
    }
  }
  useEffect(() => () => cancelReveal.current?.(), [])
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#080808' : '#f7f5ef')
    try { localStorage.setItem(themeStorageKey, theme) } catch { /* Private browsers can still switch in memory. */ }
  }, [theme])
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== themeStorageKey && event.key !== null) return
      const next = event.key === null ? 'dark' : themeFromEvent(event.newValue)
      if (next) {
        desiredTheme.current = next
        cancelReveal.current?.()
        cancelReveal.current = null
        applyTheme(next)
      }
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  return <ThemeContext.Provider value={{theme, toggleTheme}}>{children}</ThemeContext.Provider>
}
