import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../../context/useTheme'
export function ThemeToggle() {
  const {theme, toggleTheme} = useTheme()
  const label = `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`
  return <button type="button" className="theme-toggle" aria-label={label} title={label} onClick={event=>{
    const rect=event.currentTarget.getBoundingClientRect()
    toggleTheme({x:rect.left+rect.width/2,y:rect.top+rect.height/2})
  }}>{theme === 'dark' ? <Sun size={19}/> : <Moon size={19}/>}</button>
}
