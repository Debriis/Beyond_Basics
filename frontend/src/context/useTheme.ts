import { createContext, useContext } from 'react'
import type { Theme } from '../utils/theme'
import type { ThemeOrigin } from '../utils/themeReveal'
export const ThemeContext = createContext<{theme: Theme; toggleTheme: (origin?: ThemeOrigin) => void}>({theme:'dark', toggleTheme:()=>{}})
export function useTheme() { return useContext(ThemeContext) }
