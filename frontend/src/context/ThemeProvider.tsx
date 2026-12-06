import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { ThemeContext } from './useTheme'
import { storedTheme, themeFromEvent, themeStorageKey } from '../utils/theme'
export function ThemeProvider({children}: {children: ReactNode}) {
  const [theme, setTheme] = useState(() => {
    try { return storedTheme(window.localStorage) } catch { return storedTheme(null) }
  })
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#080808' : '#f7f5ef')
    try { localStorage.setItem(themeStorageKey, theme) } catch { /* Private browsers can still switch in memory. */ }
  }, [theme])
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== themeStorageKey && event.key !== null) return
      const next = event.key === null ? 'dark' : themeFromEvent(event.newValue)
      if (next) setTheme(next)
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  return <ThemeContext.Provider value={{theme, toggleTheme: () => setTheme(value => value === 'dark' ? 'light' : 'dark')}}>{children}</ThemeContext.Provider>
}
