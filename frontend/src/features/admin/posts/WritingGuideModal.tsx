import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { previewMarkdown, saveBlogGuide } from '../api'
import { errorMessage } from '@/shared/api/client'
import { HtmlContent } from '@/shared/components/HtmlContent'
import { useTheme } from '@/shared/hooks'
import type { BlogGuide } from '@/types/models'
import { formatBytes, guideSections } from './guideText'
import { MarkdownEditor } from './MarkdownEditor'
import { useConfirm } from '../useConfirm'

type Mode = 'preview' | 'edit'
type Notice = { tone: 'ok' | 'error'; text: string } | null

type Props = {
  guide: BlogGuide
  onClose: () => void
}

const ENCODER = new TextEncoder()

/** 写作规范弹窗：默认只读预览，切到编辑可改并保存回 blog/AGENTS.md。 */
export function WritingGuideModal({ guide, onClose }: Props) {
  const { theme } = useTheme()
  const queryClient = useQueryClient()
  const { confirm, dialog } = useConfirm()
  const [mode, setMode] = useState<Mode>('preview')
  const [draft, setDraft] = useState(guide.content)
  const [baseline, setBaseline] = useState(guide.content)
  const [stamp, setStamp] = useState(guide.updatedDisplay)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<Notice>(null)
  const dirty = draft !== baseline

  const sections = useMemo(() => guideSections(draft), [draft])
  const size = useMemo(() => ENCODER.encode(draft).length, [draft])

  const preview = useQuery({
    queryKey: ['admin', 'blog-guide-preview', draft],
    queryFn: () => previewMarkdown(draft),
    enabled: mode === 'preview',
  })

  const close = useCallback(() => {
    if (!dirty) {
      onClose()
      return
    }
    void confirm({
      title: '放弃未保存的修改',
      message: '写作规范还有未保存的修改。',
      confirmText: '放弃修改',
      danger: true,
    }).then((ok) => {
      if (ok) onClose()
    })
  }, [dirty, onClose, confirm])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close])

  const save = async () => {
    if (saving || !dirty) return
    setSaving(true)
    setNotice(null)
    try {
      const saved = await saveBlogGuide(draft)
      setDraft(saved.content)
      setBaseline(saved.content)
      setStamp(saved.updatedDisplay)
      setMode('preview')
      setNotice({ tone: 'ok', text: `已保存 · ${saved.updatedDisplay}` })
      await queryClient.invalidateQueries({ queryKey: ['admin', 'blog-guide'] })
    } catch (error) {
      setNotice({ tone: 'error', text: errorMessage(error) })
    } finally {
      setSaving(false)
    }
  }

  const status = saving
    ? { tone: 'muted' as const, text: '保存中…' }
    : notice
      ? { tone: notice.tone, text: notice.text }
      : dirty
        ? { tone: 'dirty' as const, text: '有未保存的修改' }
        : { tone: 'muted' as const, text: '内容与文件一致' }

  return (
    <div className="admin-modal-overlay" onMouseDown={close}>
      <div
        className="admin-modal admin-guide-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="guide-modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="admin-guide-head">
          <div className="admin-guide-head-main">
            <p className="admin-guide-modal-kicker">WRITING GUIDE · blog/AGENTS.md</p>
            <h2 id="guide-modal-title">文章编写规范</h2>
            <p className="admin-guide-modal-meta">
              <span>{sections} 节</span>
              <span>{formatBytes(size)}</span>
              <span>更新于 {stamp}</span>
            </p>
          </div>
          <button type="button" className="icon-button" onClick={close} aria-label="关闭">
            ×
          </button>
        </header>

        <div className="admin-guide-bar">
          <div className="admin-tabs">
            <button
              type="button"
              className={mode === 'preview' ? 'active' : ''}
              onClick={() => setMode('preview')}
            >
              预览
            </button>
            <button
              type="button"
              className={mode === 'edit' ? 'active' : ''}
              onClick={() => setMode('edit')}
            >
              编辑
            </button>
          </div>
          <span className="admin-guide-shortcut">⌘S 保存 · 写在这里的规则会同步给所有协作者</span>
        </div>

        <div className={mode === 'edit' ? 'admin-guide-body is-edit' : 'admin-guide-body'}>
          {mode === 'edit' ? (
            <div className="admin-guide-editor">
              <MarkdownEditor
                value={draft}
                onChange={setDraft}
                dark={theme === 'dark'}
                docKey="blog/AGENTS.md"
                onSave={() => void save()}
              />
            </div>
          ) : preview.isPending ? (
            <p className="admin-guide-status">正在生成预览…</p>
          ) : preview.isError ? (
            <p className="admin-guide-status is-error">预览生成失败，可切换到编辑继续修改。</p>
          ) : (
            <HtmlContent html={preview.data?.html ?? ''} className="prose admin-guide-prose" />
          )}
        </div>

        <footer className="admin-guide-foot">
          <span className={`admin-guide-status is-${status.tone}`}>{status.text}</span>
          <div className="admin-guide-actions">
            <button type="button" className="admin-button" onClick={close}>
              关闭
            </button>
            <button
              type="button"
              className="admin-button primary"
              onClick={() => void save()}
              disabled={!dirty || saving}
            >
              {saving ? '保存中…' : '保存'}
            </button>
          </div>
        </footer>
      </div>
      {dialog}
    </div>
  )
}
