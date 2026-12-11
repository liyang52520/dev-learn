import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'

export type Theme = 'light' | 'dark'

const KEY = 'yg-theme'

// 与 tokens.css 的 --bg 保持一致：移动端浏览器地址栏跟随页面底色。
const THEME_COLOR = { light: '#ffffff', dark: '#0b0d10' } as const

function currentTheme(): Theme {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

type ThemeValue = { theme: Theme; toggle: () => void }

const ThemeContext = createContext<ThemeValue | null>(null)

/**
 * 主题必须由 Context 提供（AGENTS 1.8.17）。
 *
 * 改造前 `useTheme` 是各自独立的 `useState`：后台顶栏与编辑页各持一份，
 * 点顶栏切换主题时编辑页那一份不会变，CodeMirror 就一直停在旧配色。
 * 现在状态只有一份，所有读取方同步更新。
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(currentTheme)

  useEffect(() => {
    const dark = theme === 'dark'
    document.documentElement.classList.toggle('dark', dark)
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme])
    localStorage.setItem(KEY, theme)
  }, [theme])

  const toggle = useCallback(() => setTheme((value) => (value === 'dark' ? 'light' : 'dark')), [])

  return <ThemeContext.Provider value={{ theme, toggle }}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeValue {
  const value = useContext(ThemeContext)
  if (value === null) {
    throw new Error('useTheme 必须在 ThemeProvider 内使用')
  }
  return value
}
