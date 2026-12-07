import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { useTheme } from './index'

function themeColor(): string | null {
  return document.querySelector('meta[name="theme-color"]')?.getAttribute('content') ?? null
}

beforeEach(() => {
  document.head.innerHTML = '<meta name="theme-color" content="#ffffff" />'
  document.documentElement.className = ''
  localStorage.clear()
})

afterEach(cleanup)

describe('useTheme', () => {
  it('切到深色时同步 theme-color，地址栏跟随页面底色', () => {
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('light')

    act(() => result.current.toggle())

    expect(result.current.theme).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(themeColor()).toBe('#0b0d10')
  })

  it('切回浅色时恢复白色', () => {
    const { result } = renderHook(() => useTheme())

    act(() => result.current.toggle())
    act(() => result.current.toggle())

    expect(result.current.theme).toBe('light')
    expect(themeColor()).toBe('#ffffff')
  })
})
