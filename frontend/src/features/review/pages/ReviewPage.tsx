import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { NotePanel } from '@/features/study/components/NotePanel'
import { useDocumentTitle } from '@/shared/hooks'

import { QuestionCard } from '../components/QuestionCard'
import { ReviewDone } from '../components/ReviewDone'
import { ReviewTop } from '../components/ReviewTop'
import { useReviewSession } from '../useReviewSession'

const ChatOverlay = lazy(() => import('@/features/chat/ChatOverlay').then((m) => ({ default: m.ChatOverlay })))

export default function ReviewPage() {
  const session = useReviewSession()
  const { phase, card, stats, answerMarkdown } = session
  const [notesOpen, setNotesOpen] = useState(false)
  useDocumentTitle(card?.question?.title ? `复习：${card.question.title}` : '复习')

  // 换卡时先回到顶部并收起笔记，避免上一张的笔记停留在新题旁边
  useLayoutEffect(() => {
    if (card?.cardId) window.scrollTo(0, 0)
    setNotesOpen(false)
  }, [card?.cardId])
  // 笔记打开时 Esc 只收起笔记，不触发「结束本轮」
  useEffect(() => {
    if (!notesOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      setNotesOpen(false)
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [notesOpen])

  if (phase === 'error') {
    const syncing = session.errorCode === 'sync_in_progress'
    const offline = !syncing && [0, 502, 503, 504].includes(session.errorStatus)
    const title = syncing ? '服务正在同步数据' : offline ? '连不上学习服务' : '这次操作没成功'
    return (
      <div className="focus-main review-page">
        <div className="review-panel review-error">
          <h1>{title}</h1>
          <p>{session.error}</p>
          <p className="review-hint">
            {syncing
              ? '正在把学习数据写入备份，通常十几秒；完成后点重试即可。'
              : offline
                ? '确认后端已启动后重试；如果刚改过数据，等同步完成再进。'
                : '数据没有丢，重新取卡就能继续；连续失败请查看后端日志。'}
          </p>
          <div className="review-error-actions">
            <button type="button" className="review-btn" onClick={session.retry}>重试</button>
            <Link to="/study" className="review-btn ghost">返回学习</Link>
          </div>
        </div>
      </div>
    )
  }

  if (phase === 'done') {
    return (
      <div className="focus-main review-page">
        <ReviewDone
          reviewed={session.reviewed}
          elapsedMs={session.elapsedMs}
          stats={stats}
          counts={session.counts}
          dueTotal={session.dueTotal}
          topics={session.topics}
          onContinue={session.continueRound}
        />
      </div>
    )
  }

  const waiting = phase === 'loading' || !card
  // 笔记由按钮控制：宽屏在卡片右侧紧贴展开，窄屏与移动端改为底部弹层
  const showNotes = notesOpen && phase === 'answer' && session.notes.length > 0
  const closeNotes = () => setNotesOpen(false)

  return (
    <div className={`focus-main review-page${showNotes ? ' has-notes' : ''}`}>
      <ReviewTop
        loaded={phase !== 'loading' || card !== null}
        counts={session.counts}
        backlog={session.dueTotal}
        streak={stats?.streak ?? 0}
        newDone={stats?.todayNew ?? null}
        newLimit={stats?.newPerDay ?? null}
        revUsed={stats?.reviewQuotaUsed ?? null}
        revLimit={stats?.revPerDay ?? null}
        revShared={stats ? !stats.newIgnoreReviewLimit : true}
        reviewed={session.reviewed}
        busy={session.busy}
        onEnd={session.endSession}
      />

      {waiting ? (
        <div className="review-panel review-loading">
          <p>{session.stuck ? '取卡有点慢，可能服务刚启动。' : '正在取卡…'}</p>
          {session.stuck && (
            <button type="button" className="review-btn" onClick={session.retry}>
              重新取卡
            </button>
          )}
        </div>
      ) : (
        <QuestionCard
          key={card.cardId}
          card={card}
          phase={phase}
          answerHtml={session.answerHtml}
          answerMarkdown={answerMarkdown}
          revealing={session.revealing}
          canUndo={session.canUndo}
          busy={session.busy}
          notes={session.notes}
          notesOpen={notesOpen}
          onReveal={() => void session.reveal()}
          onUndo={() => void session.undo()}
          onCardAction={(action) => void session.cardAction(action)}
          onRate={(rating) => void session.rate(rating)}
          onToggleNotes={() => setNotesOpen((open) => !open)}
        />
      )}
      {showNotes && (
        <>
          <button
            type="button"
            className="review-notes-backdrop"
            aria-label="关闭笔记"
            onClick={closeNotes}
          />
          <NotePanel className="review-notes" notes={session.notes} onClose={closeNotes} />
        </>
      )}

      {(phase === 'question' || phase === 'answer') && (
        <p className="review-shortcuts">空格 显示答案 · 1–4 评分 · U 撤销 · B 埋藏 · S 暂停 · F 标记 · Esc 结束本轮</p>
      )}
      {session.toast && <div className="review-toast" role="status">{session.toast}</div>}
      <Suspense fallback={null}>
        <ChatOverlay scopeKey={card ? String(card.cardId) : undefined} />
      </Suspense>
    </div>
  )
}
