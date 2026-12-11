import { act, cleanup, render, renderHook, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { ThemeProvider, useTheme } from './theme'

function themeColor(): string | null {
  return document.querySelector('meta[name="theme-color"]')?.getAttribute('content') ?? null
}

const wrapper = ({ children }: { children: ReactNode }) => (
  <ThemeProvider>{children}</ThemeProvider>
)

beforeEach(() => {
  document.head.innerHTML = '<meta name="theme-color" content="#ffffff" />'
  document.documentElement.className = ''
  localStorage.clear()
})

afterEach(cleanup)

describe('useTheme', () => {
  it('切到深色时同步 theme-color，地址栏跟随页面底色', () => {
    const { result } = renderHook(() => useTheme(), { wrapper })
    expect(result.current.theme).toBe('light')

    act(() => result.current.toggle())

    expect(result.current.theme).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(themeColor()).toBe('#0b0d10')
  })

  it('切回浅色时恢复白色', () => {
    const { result } = renderHook(() => useTheme(), { wrapper })

    act(() => result.current.toggle())
    act(() => result.current.toggle())

    expect(result.current.theme).toBe('light')
    expect(themeColor()).toBe('#ffffff')
  })

  it('同一个 Provider 下的多个读取方共享主题状态', () => {
    // 回归：改造前 useTheme 是各自的 useState，后台顶栏切换主题后
    // 编辑页那一份不变，CodeMirror 会一直停在旧配色。
    const Probe = () => {
      const { theme, toggle } = useTheme()
      return (
        <button type="button" data-theme={theme} onClick={toggle}>
          {theme}
        </button>
      )
    }
    render(
      <ThemeProvider>
        <Probe />
        <Probe />
      </ThemeProvider>,
    )
    const buttons = screen.getAllByRole('button')
    expect(buttons[0].dataset.theme).toBe('light')

    act(() => buttons[0].click())

    for (const button of screen.getAllByRole('button')) {
      expect(button.dataset.theme).toBe('dark')
    }
  })

  it('在 ThemeProvider 外使用时给出明确错误', () => {
    expect(() => renderHook(() => useTheme())).toThrow(/ThemeProvider/)
  })
})
