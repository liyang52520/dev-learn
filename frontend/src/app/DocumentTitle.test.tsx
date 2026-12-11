import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'

import { SITE_TITLE, useDocumentTitle } from '@/shared/hooks'
import { DocumentTitle } from './DocumentTitle'

afterEach(cleanup)

/**
 * 对话页切会话的顺序是「先改会话（标题变化）、后改地址」，两个 commit 分开：
 * 标题在第一个 commit 就写好了，第二个 commit 里 `DocumentTitle` 又把标签页重置成站点名。
 * 页面如果只在标题变化时才重写，就会一直停在「YG's Blog」——刷新反而正常，因为刷新时
 * 地址先到位、会话后加载，标题是最后一次写入。
 */
const ChatLikePage = () => {
  const navigate = useNavigate()
  const [title, setTitle] = useState('新对话')
  useDocumentTitle(title)
  return (
    <button
      type="button"
      onClick={() => {
        setTitle('标题 A')
        void navigate('/chat/a')
      }}
    >
      切换会话
    </button>
  )
}

/** 地址变了、标题没变：换页后标签页必须还是页面标题，不能被重置成站点名。 */
const FixedTitlePage = ({ title }: { title: string }) => {
  const navigate = useNavigate()
  useDocumentTitle(title)
  return (
    <button type="button" onClick={() => void navigate('/chat/b')}>
      去下一段会话
    </button>
  )
}

const renderAt = (initial: string, page: React.ReactNode) =>
  render(
    <MemoryRouter initialEntries={[initial]}>
      <DocumentTitle>
        <Routes>
          <Route path="*" element={page} />
        </Routes>
      </DocumentTitle>
    </MemoryRouter>,
  )

describe('路由切换与页面标题', () => {
  it('标题先变、地址后变时，标签页仍停在页面标题上', async () => {
    renderAt('/chat', <ChatLikePage />)

    expect(document.title).toBe(`新对话 · ${SITE_TITLE}`)

    await userEvent.click(screen.getByRole('button', { name: '切换会话' }))

    expect(document.title).toBe(`标题 A · ${SITE_TITLE}`)
  })

  it('地址变化而标题没变时，页面重新认领标签页', async () => {
    renderAt('/chat/a', <FixedTitlePage title="某段会话" />)

    expect(document.title).toBe(`某段会话 · ${SITE_TITLE}`)

    await userEvent.click(screen.getByRole('button', { name: '去下一段会话' }))

    expect(document.title).toBe(`某段会话 · ${SITE_TITLE}`)
  })
})
