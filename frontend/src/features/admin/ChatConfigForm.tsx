import { useCallback, useEffect, useState } from 'react'

import { errorMessage } from '@/shared/api/client'

import { AdminToast, type AdminNotice } from './AdminToast'
import { fetchChatConfig, saveChatConfig } from './api'

type ConfigState = { hasKey: boolean; visible: boolean }

/** AI 设置表单：API Key 输入 + AI 入口开关 */
export function ChatConfigForm() {
  const [state, setState] = useState<ConfigState>({ hasKey: false, visible: true })
  const [keyInput, setKeyInput] = useState('')
  const [feedback, setFeedback] = useState<AdminNotice | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setFeedback(null)
    try {
      const config = await fetchChatConfig()
      setState({ hasKey: config.hasApiKey, visible: config.aiButtonVisible })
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
      const payload: { apiKey?: string | null; aiButtonVisible: boolean } = {
        aiButtonVisible: state.visible,
      }
      if (apiKey) {
        payload.apiKey = apiKey
      } else if (keyInput === '' && state.hasKey) {
        if (!window.confirm('输入框已清空，保存后会删除当前 API Key。确定？')) {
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

  const { hasKey, visible } = state

  return (
    <div className="study-admin-section">
      <div className="study-admin-card">
        <h3>DeepSeek API Key</h3>
        <p className="study-admin-hint">
          从 DeepSeek 控制台创建后复制过来。Key 只存在服务端，前端永远看不到。
          {hasKey
            ? ' 当前已保存，环境变量 DEEPSEEK_API_KEY 若有值则以环境变量为准。'
            : ' 当前未保存。'}
        </p>
        {hasKey && <p className="study-admin-hint" style={{ color: 'var(--accent-ok)' }}>✓ 已配置</p>}
        <label>
          <span>{hasKey ? '更新 API Key（留空则不变）' : '填入 API Key'}</span>
          <input
            type="password"
            autoComplete="off"
            placeholder={hasKey ? '输入新的 Key 以替换…' : 'sk-… 或留空保持不变'}
            value={keyInput}
            onChange={(event) => setKeyInput(event.target.value)}
          />
        </label>
      </div>

      <div className="study-admin-card">
        <h3>AI 入口可见性</h3>
        <p className="study-admin-hint">
          关闭后，顶部导航的「AI 对话」按钮、页面右下角的悬浮按钮都不会显示；
          但直接输入 URL 仍然可以访问 /chat。
        </p>
        <label className="toggle-row">
          <span>在导航与悬浮窗中显示 AI 入口</span>
          <button
            type="button"
            role="switch"
            aria-checked={visible}
            className={visible ? 'toggle on' : 'toggle off'}
            onClick={() => setState({ ...state, visible: !visible })}
          >
            <span className="toggle-track" aria-hidden="true" />
            <span className="toggle-thumb" aria-hidden="true" />
          </button>
        </label>
      </div>

      <button type="button" className="admin-button primary" disabled={busy} onClick={() => void save()}>
        保存
      </button>

      <AdminToast notice={feedback} onClose={() => setFeedback(null)} />
    </div>
  )
}
