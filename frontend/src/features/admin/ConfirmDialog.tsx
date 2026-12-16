import { useEffect, useRef } from 'react'

export type ConfirmOptions = {
  title: string
  /** 正文：支持多段，空行分段。 */
  message: string
  confirmText?: string
  cancelText?: string
  /** 危险操作（删除、覆盖）用红色确认按钮。 */
  danger?: boolean
}

type Props = ConfirmOptions & {
  onConfirm: () => void
  onCancel: () => void
}

/**
 * 后台统一的确认弹窗，替代 window.confirm。
 *
 * 原生 confirm 在 macOS 上由系统绘制，字体、配色和站点完全脱节，
 * 长文案还会被塞进窄框里；这里复用 admin-modal 的既有样式，
 * 段落之间保留空行，Esc / 点遮罩关闭。
 */
export function ConfirmDialog({
  title,
  message,
  confirmText = '确定',
  cancelText = '取消',
  danger = false,
  onConfirm,
  onCancel,
}: Props) {
  const cancelRef = useRef(onCancel)

  useEffect(() => {
    cancelRef.current = onCancel
  }, [onCancel])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        cancelRef.current()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const paragraphs = message.split('\n').filter((line) => line.trim() !== '')

  return (
    <div className="admin-modal-overlay" onMouseDown={onCancel}>
      <div
        className="admin-modal admin-confirm"
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="admin-modal-head">
          <h2>{title}</h2>
        </div>
        <div className="admin-confirm-body">
          {paragraphs.map((line, index) => (
            <p key={index}>{line}</p>
          ))}
        </div>
        <div className="admin-modal-actions">
          <button type="button" className="admin-button" onClick={onCancel} autoFocus>
            {cancelText}
          </button>
          <button
            type="button"
            className={danger ? 'admin-button danger' : 'admin-button primary'}
            onClick={onConfirm}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}
