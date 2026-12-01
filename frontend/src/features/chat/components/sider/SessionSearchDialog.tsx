import clsx from 'clsx'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslate } from '../../i18n/index'
import { loadSearchIndex, searchSessions, type SessionSearchHit } from '../../services/chat/sessionSearch'
import { setScrollTarget } from '../../services/chat/scrollTarget'
import { selectSession, useChatStore } from '../../services/chat/store'
import { IconCloseFill14, IconSearchOutline16 } from '../base/icons'
import { Modal } from '../base/Modal'
import { closeMobileSider } from './mobileSiderState'
import styles from './SessionSearchDialog.module.css'

/** 只高亮第一处命中，避免长文本里出现大量标记 */
const Highlight = ({ text, query }: { text: string; query: string }) => {
  const keyword = query.trim()
  if (!keyword) {
    return <>{text}</>
  }
  const index = text.toLowerCase().indexOf(keyword.toLowerCase())
  if (index === -1) {
    return <>{text}</>
  }
  return (
    <>
      {text.slice(0, index)}
      <mark>{text.slice(index, index + keyword.length)}</mark>
      {text.slice(index + keyword.length)}
    </>
  )
}

const formatTime = (time: number) => new Date(time).toLocaleDateString()

/** 会话搜索：检索标题与正文，点击结果打开会话并定位到命中消息 */
export const SessionSearchDialog = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const t = useTranslate()
  const sessions = useChatStore((state) => state.sessions)
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState<Awaited<ReturnType<typeof loadSearchIndex>> | null>(null)
  const [loading, setLoading] = useState(false)
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) {
      return
    }
    setQuery('')
    setActive(0)
    setIndex(null)
    setLoading(true)
    let cancelled = false
    void loadSearchIndex(sessions)
      .then((next) => {
        if (!cancelled) {
          setIndex(next)
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [open, sessions])

  const hits = useMemo(() => (index ? searchSessions(index, query) : []), [index, query])

  useEffect(() => {
    setActive(0)
  }, [query])

  const pick = (hit: SessionSearchHit) => {
    const { messageId } = hit
    const alreadyActive = useChatStore.getState().activeId === hit.summary.id
    if (messageId && !alreadyActive) {
      setScrollTarget(hit.summary.id, messageId)
    }
    selectSession(hit.summary.id)
    if (messageId && alreadyActive) {
      // 已在当前会话时 selectSession 不会触发重渲染，直接定位到命中消息
      requestAnimationFrame(() => {
        document
          .querySelector<HTMLElement>(`[data-message-id="${CSS.escape(messageId)}"]`)
          ?.scrollIntoView({ block: 'center' })
      })
    }
    closeMobileSider()
    onClose()
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (hits.length) {
        setActive((current) => Math.min(current + 1, hits.length - 1))
      }
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (hits.length) {
        setActive((current) => Math.max(current - 1, 0))
      }
      return
    }
    if (event.key === 'Enter' && hits[active]) {
      event.preventDefault()
      pick(hits[active])
    }
  }

  if (!open) {
    return null
  }

  return (
    <Modal
      title={t('sessionSearchTitle')}
      hideHeader
      onClose={onClose}
      className={styles.dialog}
      mainClassName={styles.main}
    >
      <div className={styles.searchBox}>
        <IconSearchOutline16 />
        <input
          ref={inputRef}
          autoFocus
          className={styles.input}
          value={query}
          placeholder={t('sessionSearchPlaceholder')}
          aria-label={t('sessionSearchPlaceholder')}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={onKeyDown}
        />
        <span className={styles.divider} aria-hidden="true" />
        <button
          type="button"
          className={styles.clear}
          aria-label={t('close')}
          onClick={() => {
            if (query) {
              setQuery('')
              inputRef.current?.focus()
              return
            }
            onClose()
          }}
        >
          <IconCloseFill14 />
        </button>
      </div>
      <div className={styles.results} role="listbox">
        {loading ? (
          <div className={styles.hint}>{t('sessionSearchLoading')}</div>
        ) : query.trim() && hits.length === 0 ? (
          <div className={styles.hint}>{t('sessionSearchEmpty')}</div>
        ) : (
          hits.map((hit, position) => (
            <button
              key={hit.summary.id}
              type="button"
              role="option"
              aria-selected={position === active}
              className={clsx(styles.item, position === active && styles.active)}
              onMouseEnter={() => setActive(position)}
              onClick={() => pick(hit)}
            >
              <div className={styles.title}>
                <Highlight text={hit.summary.title || t('untitledChat')} query={query} />
              </div>
              {hit.snippet ? (
                <div className={styles.snippet}>
                  <Highlight text={hit.snippet} query={query} />
                </div>
              ) : null}
              <div className={styles.meta}>{formatTime(hit.summary.updatedAt)}</div>
            </button>
          ))
        )}
      </div>
    </Modal>
  )
}
