import { createContext, useContext } from 'react'
import type { Theme } from '../utils/theme'
export const ThemeContext = createContext<{theme: Theme; toggleTheme: () => void}>({theme:'dark', toggleTheme:()=>{}})
export function useTheme() { return useContext(ThemeContext) }
