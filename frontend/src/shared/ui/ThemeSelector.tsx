import { useState } from 'react'
import { Moon, Sun } from 'lucide-react'

export function ThemeSelector() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')
  const [notice, setNotice] = useState('')
  function changeTheme(value: string) {
    const next = value === 'dark' ? 'dark' : 'light'
    document.documentElement.dataset.theme = next
    document.documentElement.classList.remove('light', 'dark')
    document.documentElement.classList.add(next)
    setTheme(next)
    try {
      localStorage.setItem('nexora-theme', next)
      setNotice('Preferencia guardada en este dispositivo.')
    } catch {
      setNotice('Tema aplicado. Este navegador no permite guardar la preferencia.')
    }
  }
  return (
    <div className="max-w-xs">
      <label htmlFor="theme" className="mb-2 flex items-center gap-2 text-sm font-semibold">
        {theme === 'light' ? <Sun aria-hidden="true" size={18} /> : <Moon aria-hidden="true" size={18} />}
        Apariencia
      </label>
      <select id="theme" value={theme} onChange={event => changeTheme(event.target.value)}
        className="min-h-11 w-full rounded-md border border-border-strong bg-surface px-3 text-foreground">
        <option value="light">Claro</option>
        <option value="dark">Oscuro</option>
      </select>
      <p role="status" className="mt-2 min-h-10 text-xs text-muted">{notice || 'Solo guardamos tu preferencia de tema.'}</p>
    </div>
  )
}
