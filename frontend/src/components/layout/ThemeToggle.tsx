import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../../context/useTheme'
export function ThemeToggle() {
  const {theme, toggleTheme} = useTheme()
  const label = `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`
  return <button type="button" className="theme-toggle" aria-label={label} title={label} onClick={toggleTheme}>{theme === 'dark' ? <Sun size={19}/> : <Moon size={19}/>}</button>
}
