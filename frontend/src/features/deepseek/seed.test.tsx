import { render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

// jsdom 没有 matchMedia，而 Tooltip、视口断点在模块加载时就会读一次，必须在 import 之前补上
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

import { AssistantMessage } from '../chat/components/messages/AssistantMessage'
import type { AssistantMessage as AssistantMessageType } from '../chat/services/chat/types'
import { buildReplyView } from '../chat/services/chat/view'
import { createLearningSeed } from './seed'

const seed = createLearningSeed()
const replies = seed.filter(
  (message): message is AssistantMessageType => message.role === 'assistant'
)

const renderReply = (message: AssistantMessageType, learning = true) =>
  render(
    <AssistantMessage
      sessionId="session"
      message={message}
      isLast
      streaming={false}
      busy={false}
      versions={{ ids: [], index: -1 }}
      onSelectVersion={() => undefined}
      learning={learning}
    />
  )

describe('伪装页预置回答', () => {
  it('两轮回答都带思考、联网搜索、打开网页与正文引用', () => {
    expect(replies).toHaveLength(2)
    for (const reply of replies) {
      const view = buildReplyView(reply, false)
      const kinds = view.steps.map((step) => step.type)
      expect(kinds).toContain('thinking')
      expect(kinds).toContain('search')
      expect(kinds).toContain('open')
      expect(view.answer?.markdown).toContain('[citation:1]')
      expect(view.searchResults.length).toBeGreaterThan(3)
      expect(reply.thinking).toBe(true)
      expect(reply.search).toBe(true)
    }
  })

  it('思考用时与搜索、浏览、网页来源的数字彼此对得上', () => {
    const view = buildReplyView(replies[0], false)
    // 三段思考：7.6s + 3.3s + 3.5s
    expect(view.steps.filter((step) => step.type === 'thinking')).toHaveLength(3)
    expect(view.searchResults).toHaveLength(7)
    expect(view.sources).toHaveLength(7)
    expect(view.steps.find((step) => step.type === 'search')).toMatchObject({ status: 'done' })
    expect(view.steps.find((step) => step.type === 'open')?.pages).toHaveLength(3)
  })

  it('每个工具调用都有对应结果，网页 id 不重不漏（漏了会渲染出无 key 的行）', () => {
    for (const reply of replies) {
      const uses = reply.blocks.filter((block) => block.type === 'server_tool_use')
      const results = reply.blocks.filter(
        (block) =>
          block.type === 'web_search_tool_result' || block.type === 'web_fetch_tool_result'
      )
      const useIds = uses.map((block) => block.id)
      expect(new Set(useIds).size).toBe(useIds.length)
      expect(results.map((block) => block.tool_use_id).sort()).toEqual([...useIds].sort())
      for (const block of uses) {
        expect(block.id).toMatch(/^srvtoolu_ds_\d{2}_[0-9a-f]{32}$/)
      }
      const pages = buildReplyView(reply, false).steps.flatMap((step) =>
        step.type === 'open' ? step.pages : []
      )
      expect(pages.every((page) => Boolean(page.id))).toBe(true)
      expect(new Set(pages.map((page) => page.id)).size).toBe(pages.length)
    }
  })

  it('学习会话里的假历史回答照样渲染思考、工具行与「N 个网页」胶囊', async () => {
    const { container } = renderReply(replies[0])

    expect(await screen.findByText('已思考（用时 14 秒）')).toBeTruthy()
    expect(await screen.findByText('搜索到 7 个网页')).toBeTruthy()
    expect(await screen.findByText('浏览 3 个页面')).toBeTruthy()
    expect(await screen.findByText('7 个网页')).toBeTruthy()
    await waitFor(() => expect(container.querySelectorAll('.ds-markdown-cite').length).toBeGreaterThan(0))
  })

  it('真正的学习回答不带思考过程，保持原来的干净版式', () => {
    const plain: AssistantMessageType = {
      ...replies[0],
      seed: undefined,
      thinking: undefined,
      blocks: [{ type: 'text', text: '答案正文' }],
    }
    const { container } = renderReply(plain)

    expect(container.textContent).toContain('答案正文')
    expect(container.textContent).not.toContain('已思考')
    expect(container.textContent).not.toContain('个网页')
  })
})
