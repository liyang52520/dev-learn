import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { SITE_TITLE, useDocumentTitle } from './index'

beforeEach(() => {
  document.title = '旧标题'
})

afterEach(cleanup)

describe('useDocumentTitle', () => {
  it('把页面标题拼成「页面 · 站点」', () => {
    renderHook(() => useDocumentTitle('归档'))

    expect(document.title).toBe(`归档 · ${SITE_TITLE}`)
  })

  it('没有具体标题时回到站点名', () => {
    renderHook(() => useDocumentTitle())

    expect(document.title).toBe(SITE_TITLE)
  })

  it('学习线可以换成自己的站点名', () => {
    renderHook(() => useDocumentTitle('元空间会溢出吗？', 'Java 面试宝典'))

    expect(document.title).toBe('元空间会溢出吗？ · Java 面试宝典')
  })

  it('标题变化时同步更新标签页', () => {
    const { rerender } = renderHook(({ title }) => useDocumentTitle(title), {
      initialProps: { title: '第一篇' },
    })

    rerender({ title: '第二篇' })

    expect(document.title).toBe(`第二篇 · ${SITE_TITLE}`)
  })

  it('空白标题按没有标题处理', () => {
    renderHook(() => useDocumentTitle('   '))

    expect(document.title).toBe(SITE_TITLE)
  })
})
