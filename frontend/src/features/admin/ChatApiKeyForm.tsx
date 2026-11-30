import { useCallback, useEffect, useState } from 'react'

import { errorMessage } from '@/shared/api/client'

import { AdminToast, type AdminNotice } from './AdminToast'
import { fetchChatConfig, saveChatConfig } from './api'

/** DeepSeek API Key：保存按钮只作用于 Key，不改动悬浮按钮开关。 */
export function ChatApiKeyForm() {
  const [hasKey, setHasKey] = useState(false)
  // 接口要求同时提交开关值，这里保留读到的原值，保存时原样带回
  const [aiButtonVisible, setAiButtonVisible] = useState(false)
  const [keyInput, setKeyInput] = useState('')
  const [feedback, setFeedback] = useState<AdminNotice | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const config = await fetchChatConfig()
      setHasKey(config.hasApiKey)
      setAiButtonVisible(config.aiButtonVisible)
    } catch (error) {
      setFeedback({ tone: 'error', text: errorMessage(error) })
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const save = async () => {
    if (busy) return
    setBusy(true)
    setFeedback(null)
    try {
      const apiKey = keyInput.trim()
      const payload: { apiKey?: string; aiButtonVisible: boolean } = { aiButtonVisible }
      if (apiKey) {
        payload.apiKey = apiKey
      } else if (keyInput === '' && hasKey) {
        if (!window.confirm('输入框已清空，保存后会删除当前 API Key。确定删除？')) {
          setBusy(false)
          return
        }
        payload.apiKey = ''
      }
      await saveChatConfig(payload)
      setKeyInput('')
      setFeedback({ tone: 'success', text: '已保存，立即生效' })
      await load()
    } catch (error) {
      setFeedback({ tone: 'error', text: errorMessage(error) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="chat-admin-card">
      <div className="chat-admin-card-head">
        <h2>DeepSeek API Key</h2>
        <p>
          在 DeepSeek 控制台创建后填入，只保存在服务端。若已配置 <code>DEEPSEEK_API_KEY</code>{' '}
          环境变量，则以环境变量为准。
        </p>
      </div>
      <div className="chat-admin-label-row">
        <span className="chat-admin-label">API Key</span>
        <span className={hasKey ? 'chat-admin-badge is-ok' : 'chat-admin-badge'}>
          {hasKey ? '已配置' : '未配置'}
        </span>
      </div>
      <input
        className="chat-admin-input"
        type="password"
        autoComplete="off"
        spellCheck={false}
        placeholder={hasKey ? '留空保持不变，或输入新 Key 替换' : 'sk-...'}
        value={keyInput}
        onChange={(event) => setKeyInput(event.target.value)}
      />
      <p className="chat-admin-help">
        出于安全考虑，已保存的 Key 不会回显。保存后写入服务端，浏览器永远拿不到原文。
      </p>

      <div className="chat-admin-actions">
        <button type="button" className="admin-button primary" disabled={busy} onClick={() => void save()}>
          {busy ? '保存中…' : '保存'}
        </button>
      </div>

      <AdminToast notice={feedback} onClose={() => setFeedback(null)} />
    </section>
  )
}
