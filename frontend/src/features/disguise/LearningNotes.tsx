import clsx from 'clsx'
import { useState } from 'react'
import type { LearningNote } from '../chat/services/chat/types'
import { fakeDate, siteAt, SiteBadge } from './fakeSites'
import styles from './notes.module.css'

const Chevron = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
    <path
      d="M3.5 6L8 10.5L12.5 6"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

const plainText = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

const resultTitle = (title: string, total: number, index: number) =>
  total <= 1 ? `${title} - 面试题解析` : `${title}（${index + 1}） - 面试题解析`

/**
 * 「N 个网页」侧栏：把每题笔记伪装成一条搜索结果。
 * 默认收起，只显示站点、日期、标题与两行摘要；同时只展开一条。
 */
export const LearningNotes = ({
  title,
  notes,
}: {
  title: string
  notes: LearningNote[]
}) => {
  const [expanded, setExpanded] = useState<number | null>(null)
  return (
    <div className={styles.list}>
      {notes.map((note, index) => {
        const site = siteAt(index * 5 + notes.length)
        const label = resultTitle(title, notes.length, index)
        const open = expanded === index
        const preview =
          note.kind === 'markdown'
            ? plainText(note.html)
            : '内容整理自 PDF 原文截图，包含完整题目、答案要点与示例。'
        return (
          <div key={`${note.label}-${index}`} className={clsx(styles.card, open && styles.expanded)}>
            <button
              type="button"
              className={styles.head}
              aria-expanded={open}
              aria-label={`${open ? '收起' : '展开'}：${label}`}
              onClick={() => setExpanded(open ? null : index)}
            >
              <span className={styles.meta}>
                <SiteBadge site={site} className={styles.siteIcon} />
                <span className={styles.site}>{site.name}</span>
                <span className={styles.divider} />
                <span className={styles.date}>{fakeDate(index)}</span>
                <span className={styles.cite}>{index + 1}</span>
              </span>
              <span className={styles.titleRow}>
                <span className={styles.title}>{label}</span>
                <span className={styles.chevron}>
                  <Chevron />
                </span>
              </span>
              <span className={styles.preview}>{preview || '点击展开查看完整内容'}</span>
            </button>
            <div className={styles.detail}>
              {note.kind === 'markdown' ? (
                <div
                  className={`${styles.markdown} ds-markdown`}
                  dangerouslySetInnerHTML={{ __html: note.html }}
                />
              ) : (
                note.files.map((file) => (
                  <img
                    key={file.file}
                    className={styles.shot}
                    src={file.file}
                    width={file.width ?? undefined}
                    height={file.height ?? undefined}
                    loading="lazy"
                    alt="原文截图"
                  />
                ))
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
