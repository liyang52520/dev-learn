import { AdminTopbar } from './AdminTopbar'
import { ChatConfigForm } from './ChatConfigForm'

/**
 * AI 设置页：API Key 与 AI 入口可见性。
 *
 * API Key 优先使用 DEEPSEEK_API_KEY 环境变量（优先级更高，页面保存的值只在环境变量缺失时生效）。
 * 出于安全考虑，已保存的 Key 不会回显，只告诉你"有没有"。
 */
export default function AdminChatPage() {
  return (
    <>
      <AdminTopbar />
      <main className="admin-page chat-admin-page">
        <div className="admin-page-head">
          <div>
            <p className="admin-kicker">AI CHAT</p>
            <h1>AI 对话设置</h1>
            <p className="admin-lede">
              API Key 保存在服务端，浏览器不接触。Key 可以写在 <code>DEEPSEEK_API_KEY</code>{' '}
              环境变量里（优先级更高），也可以在下面填入；两边都空时发送消息会提示 503。
            </p>
          </div>
        </div>
        <ChatConfigForm />
      </main>
    </>
  )
}
