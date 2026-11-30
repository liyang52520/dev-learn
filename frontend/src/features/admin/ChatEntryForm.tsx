import { useCallback, useEffect, useState } from 'react'

import { errorMessage } from '@/shared/api/client'

import { AdminToast, type AdminNotice } from './AdminToast'
import { fetchChatConfig, saveChatConfig } from './api'

/** 页面内悬浮按钮：切换即保存，不需要单独的保存按钮。 */
export function ChatEntryForm() {
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<AdminNotice | null>(null)

  const load = useCallback(async () => {
    try {
      const config = await fetchChatConfig()
      setVisible(config.aiButtonVisible)
    } catch (error) {
      setFeedback({ tone: 'error', text: errorMessage(error) })
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const toggle = async () => {
    if (busy) return
    const next = !visible
    setBusy(true)
    setFeedback(null)
    setVisible(next)
    try {
      const config = await saveChatConfig({ aiButtonVisible: next })
      setVisible(config.aiButtonVisible)
      setFeedback({
        tone: 'success',
        text: next ? '已开启，右下角按钮将常驻显示' : '已关闭，仅用过「问 AI」后显示',
      })
    } catch (error) {
      setVisible(!next)
      setFeedback({ tone: 'error', text: errorMessage(error) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="chat-admin-card">
      <div className="chat-admin-card-head">
        <h2>页面内悬浮按钮</h2>
        <p>
          只控制页面右下角的悬浮按钮是否默认常驻。关闭时平时不显示，在任意页面用划词或
          「问 AI」追问过之后才出现；顶部导航的「AI 对话」始终可用。
        </p>
      </div>
      <div className="chat-admin-switch-row">
        <div>
          <span className="chat-admin-label">默认显示 AI 悬浮按钮</span>
          <p className="chat-admin-help">关闭（默认）：只有用过「问 AI」之后才显示。切换后立即保存。</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={visible}
          aria-label="默认显示 AI 悬浮按钮"
          aria-busy={busy}
          className="chat-switch"
          onClick={() => void toggle()}
        >
          <span className="chat-switch-thumb" aria-hidden="true" />
        </button>
      </div>

      <AdminToast notice={feedback} onClose={() => setFeedback(null)} />
    </section>
  )
}
