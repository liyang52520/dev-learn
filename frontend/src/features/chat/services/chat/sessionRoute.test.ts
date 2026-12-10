import { describe, expect, it } from 'vitest'

import { readSessionId, sessionPath, sitePath } from './sessionRoute'

/**
 * 会话地址的解析规则：`<基路径>` 是新对话，`<基路径>/<id>` 是打开某段会话。
 * 这里只测纯函数，站点与伪装页共用同一套规则。
 */
describe('会话地址', () => {
  it('基路径本身就是新建对话', () => {
    expect(readSessionId('/chat', '/chat')).toBeNull()
    expect(readSessionId('/disguise/chat', '/disguise/chat')).toBeNull()
    expect(readSessionId('/chat/', '/chat')).toBeNull()
  })

  it('取基路径后那一段作为会话 id', () => {
    expect(readSessionId('/chat/abc', '/chat')).toBe('abc')
    expect(readSessionId('/chat/abc/', '/chat')).toBe('abc')
    expect(readSessionId('/disguise/chat/abc', '/disguise/chat')).toBe('abc')
  })

  it('id 允许含中文与空格，解析时还原', () => {
    const path = sessionPath('/chat', '中文 会话')
    expect(path).toBe('/chat/%E4%B8%AD%E6%96%87%20%E4%BC%9A%E8%AF%9D')
    expect(readSessionId(path, '/chat')).toBe('中文 会话')
  })

  it('更深的路径不算会话地址，避免把子路由当成会话', () => {
    expect(readSessionId('/chat/abc/def', '/chat')).toBeNull()
    expect(readSessionId('/disguise/chat/abc/def', '/disguise/chat')).toBeNull()
  })

  it('别的前缀不匹配，不会被误认成会话', () => {
    expect(readSessionId('/chatter', '/chat')).toBeNull()
    expect(readSessionId('/disguise/chatter/abc', '/disguise/chat')).toBeNull()
    expect(readSessionId('/', '/chat')).toBeNull()
  })

  it('新建对话回到基路径', () => {
    expect(sessionPath('/chat', null)).toBe('/chat')
    expect(sessionPath('/disguise/chat', null)).toBe('/disguise/chat')
  })

  it('去掉部署子路径，得到与路由同一坐标系的路径', () => {
    // 本地开发 BASE_URL 为 /，等于原样返回
    expect(sitePath('/chat/abc')).toBe('/chat/abc')
    expect(sitePath('/')).toBe('/')
  })
})
