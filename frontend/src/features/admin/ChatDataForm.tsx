import { useEffect, useRef, useState } from 'react'

import { clearHistory, exportHistory, importHistory } from '@/features/chat/services/chat/backup'
import { initChat, useChatStore } from '@/features/chat/services/chat/store'

import { useConfirm } from './useConfirm'

type Notice = { tone: 'success' | 'error'; text: string } | null

/** 对话数据：导入、导出与清空全部历史对话，复用对话模块的导入导出实现。 */
export function ChatDataForm() {
  const ready = useChatStore((state) => state.ready)
  const importing = useChatStore((state) => state.importingHistory)
  const empty = useChatStore((state) => state.sessions.length === 0)
  const [busy, setBusy] = useState<'export' | 'import' | 'delete' | null>(null)
  const [notice, setNotice] = useState<Notice>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const { confirm, dialog } = useConfirm()

  useEffect(() => {
    void initChat()
  }, [])

  const locked = busy !== null || importing

  const onExport = async () => {
    setBusy('export')
    setNotice(null)
    try {
      await initChat()
      const { name, blob } = await exportHistory()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = name
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
      setNotice({ tone: 'success', text: '已开始下载' })
    } catch {
      setNotice({ tone: 'error', text: '导出失败，请稍后再试' })
    } finally {
      setBusy(null)
    }
  }

  const onPickFile = async (file: File) => {
    const ok = await confirm({
      title: '导入历史对话',
      message: '导入会覆盖当前全部历史对话与附件，确定继续？',
      confirmText: '导入',
      danger: true,
    })
    if (!ok) return
    setBusy('import')
    setNotice(null)
    try {
      const count = await importHistory(file)
      setNotice({ tone: 'success', text: `已导入 ${count} 个对话` })
    } catch {
      setNotice({
        tone: 'error',
        text: '导入失败，请确认文件是 DeepSeek 导出的历史对话 ZIP 后重试',
      })
    } finally {
      setBusy(null)
    }
  }

  const onDelete = async () => {
    const ok = await confirm({
      title: '清空全部对话',
      message: '删除后所有对话、附件和未发送草稿都将被清空且无法找回，确定删除？',
      confirmText: '全部删除',
      danger: true,
    })
    if (!ok) return
    setBusy('delete')
    setNotice(null)
    try {
      await clearHistory()
      setNotice({ tone: 'success', text: '已清空全部对话' })
    } catch {
      setNotice({ tone: 'error', text: '删除失败，请重试' })
    } finally {
      setBusy(null)
    }
  }

  return (
    <section className="chat-admin-card">
      <div className="chat-admin-card-head">
        <h2>对话数据</h2>
        <p>导入会覆盖全部历史对话，导出为可再次导入的 ZIP，删除不可恢复。</p>
      </div>

      <div className="chat-admin-field">
        <div>
          <span className="chat-admin-label">导出所有历史对话</span>
          <p className="chat-admin-help">包含对话、图片原件与附件信息，不含 API Key。</p>
        </div>
        <button
          type="button"
          className="admin-button"
          disabled={locked || !ready || empty}
          onClick={() => void onExport()}
        >
          {busy === 'export' ? '导出中…' : '下载'}
        </button>
      </div>

      <div className="chat-admin-field">
        <div>
          <span className="chat-admin-label">导入历史对话</span>
          <p className="chat-admin-help">上传 DeepSeek 导出的 ZIP，会覆盖当前全部对话。</p>
        </div>
        <button
          type="button"
          className="admin-button"
          disabled={locked}
          onClick={() => fileRef.current?.click()}
        >
          {busy === 'import' ? '导入中…' : '上传'}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".zip,application/zip,application/x-zip-compressed"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) {
              void onPickFile(file)
            }
          }}
        />
      </div>

      <div className="chat-admin-field">
        <div>
          <span className="chat-admin-label">删除所有对话</span>
          <p className="chat-admin-help">清空服务端保存的对话、附件与未发送草稿，无法找回。</p>
        </div>
        <button
          type="button"
          className="admin-button danger"
          disabled={locked || empty}
          onClick={() => void onDelete()}
        >
          {busy === 'delete' ? '删除中…' : '删除'}
        </button>
      </div>

      {notice ? (
        <p className={`chat-admin-note ${notice.tone === 'error' ? 'is-error' : 'is-ok'}`}>
          {notice.text}
        </p>
      ) : null}
      {dialog}
    </section>
  )
}
