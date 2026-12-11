import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * 入口必须自己发起会话列表的首次读取。
 *
 * 这里曾经漏过：`fe86506` 把三个入口的状态选择器收口到 `useChatBoot` 时，
 * 顺手删掉了 `App.tsx` 里的 `useEffect(() => void initChat(), [])`，
 * 于是 `/chat` 的 `ready` 永远是 false，页面永远停在「正在加载对话...」。
 * 伪装页与悬浮窗各自留着这一行，所以只有 `/chat` 坏——正是「同样都是对话页，
 * 伪装页正常」的由来。这条测试只锁「入口有没有调 initChat」，不测渲染细节。
 */
const initChat = vi.fn(() => Promise.resolve())

vi.mock('../services/chat/store', async () => {
  const actual = await vi.importActual<typeof import('../services/chat/store')>(
    '../services/chat/store',
  )
  return { ...actual, initChat: () => initChat() }
})

// jsdom 没有 matchMedia，而入口在模块加载时就会读一次视口断点；必须在 import 之前补上
vi.hoisted(() => {
  if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
    window.matchMedia = (query: string) =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      }) as MediaQueryList
  }
})

beforeEach(() => {
  initChat.mockClear()
})

afterEach(cleanup)

describe('全页对话入口', () => {
  it('挂载时读取会话列表', async () => {
    const { App } = await import('./App')
    render(
      <MemoryRouter initialEntries={['/chat']}>
        <App />
      </MemoryRouter>,
    )
    await waitFor(() => expect(initChat).toHaveBeenCalledTimes(1))
    // 没有加载完成前停在加载态，而不是白屏
    expect(screen.getByRole('status').textContent).toContain('正在加载对话')
  })
})
