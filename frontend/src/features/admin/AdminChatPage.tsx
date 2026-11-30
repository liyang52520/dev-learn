import { useSearchParams } from 'react-router-dom'

import { AdminTopbar } from './AdminTopbar'
import { ChatApiKeyForm } from './ChatApiKeyForm'
import { ChatDataForm } from './ChatDataForm'
import { ChatEntryForm } from './ChatEntryForm'
import { ChatPreferenceForm } from './ChatPreferenceForm'

type Tab = 'key' | 'entry' | 'preference' | 'data'

/**
 * AI 设置页：左侧分区导航 + 右侧内容，布局与学习设置页保持一致。
 *
 * API Key 优先使用 DEEPSEEK_API_KEY 环境变量（优先级更高，页面保存的值只在环境变量缺失时生效）。
 * 出于安全考虑，已保存的 Key 不会回显，只告诉你"有没有"。
 */
export default function AdminChatPage() {
  const [params, setParams] = useSearchParams()
  const requested = params.get('tab')
  const tab: Tab =
    requested === 'entry' || requested === 'preference' || requested === 'data' ? requested : 'key'
  const switchTab = (next: Tab) =>
    setParams(next === 'key' ? {} : { tab: next }, { replace: true })

  return (
    <>
      <AdminTopbar />
      <main className="admin-page chat-admin-page">
        <div className="admin-page-head">
          <div>
            <p className="admin-kicker">AI CHAT</p>
            <h1>AI 对话设置</h1>
            <p className="admin-lede">
              配置 DeepSeek API Key、页面内悬浮按钮，以及对话的朗读、位置与历史数据。
            </p>
          </div>
        </div>

        <div className="study-admin-layout">
          <nav className="study-admin-nav" aria-label="AI 设置分区">
            <button
              type="button"
              className={tab === 'key' ? 'is-active' : undefined}
              aria-current={tab === 'key' ? 'page' : undefined}
              onClick={() => switchTab('key')}
            >
              接口设置
              <span>DeepSeek API Key</span>
            </button>
            <button
              type="button"
              className={tab === 'entry' ? 'is-active' : undefined}
              aria-current={tab === 'entry' ? 'page' : undefined}
              onClick={() => switchTab('entry')}
            >
              悬浮按钮
              <span>右下角入口显隐</span>
            </button>
            <button
              type="button"
              className={tab === 'preference' ? 'is-active' : undefined}
              aria-current={tab === 'preference' ? 'page' : undefined}
              onClick={() => switchTab('preference')}
            >
              对话偏好
              <span>朗读音色与位置</span>
            </button>
            <button
              type="button"
              className={tab === 'data' ? 'is-active' : undefined}
              aria-current={tab === 'data' ? 'page' : undefined}
              onClick={() => switchTab('data')}
            >
              对话数据
              <span>导入、导出与清空</span>
            </button>
          </nav>

          <div className="study-admin-content">
            {tab === 'key' ? (
              <div className="chat-admin">
                <ChatApiKeyForm />
              </div>
            ) : null}
            {tab === 'entry' ? (
              <div className="chat-admin">
                <ChatEntryForm />
              </div>
            ) : null}
            {tab === 'preference' ? (
              <div className="chat-admin">
                <ChatPreferenceForm />
              </div>
            ) : null}
            {tab === 'data' ? (
              <div className="chat-admin">
                <ChatDataForm />
              </div>
            ) : null}
          </div>
        </div>
      </main>
    </>
  )
}
