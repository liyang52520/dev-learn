import * as db from './db'
import {
  deletingSessions,
  get,
  getSession,
  set,
  streamFlushes,
  trimSessionCache,
  unsavedSessions,
} from './core'
import { currentEpoch } from './epoch'

/** 保存失败时保留原件，重试成功后才释放。 */
export const pendingFiles = new Map<string, db.StoredFile[]>()

export const addPendingFiles = (sessionId: string, files: db.StoredFile[]) => {
  pendingFiles.set(sessionId, [...(pendingFiles.get(sessionId) ?? []), ...files])
}

export const dropPendingFiles = (sessionId: string) => pendingFiles.delete(sessionId)

export const persist = (sessionId: string) => {
  const session = getSession(sessionId)
  // 学习会话只活在当前页面，不写对话存储
  if (session && session.kind !== 'learning') {
    unsavedSessions.add(sessionId)
    if (deletingSessions.has(sessionId)) {
      return
    }
    const epoch = currentEpoch()
    const files = pendingFiles.get(sessionId)
    void db
      .saveSession(session, files)
      .then(() => {
        if (epoch !== currentEpoch() || !getSession(sessionId)) {
          return
        }
        if (pendingFiles.get(sessionId) === files) {
          pendingFiles.delete(sessionId)
        }
        if (getSession(sessionId) === session) {
          unsavedSessions.delete(sessionId)
          set((state) => ({
            sessionSaveErrors: Object.fromEntries(
              Object.entries(state.sessionSaveErrors).filter(([id]) => id !== sessionId)
            ),
          }))
          trimSessionCache()
        }
      })
      .catch((error: unknown) => {
        db.reportStorageError('save session')(error)
        if (epoch === currentEpoch() && getSession(sessionId)) {
          set((state) => ({
            sessionSaveErrors: { ...state.sessionSaveErrors, [sessionId]: true },
          }))
        }
      })
  }
}

export const retrySaveSessions = () => {
  if (!get().importingHistory) {
    unsavedSessions.forEach(persist)
  }
}

/** 离开前先合并尚未绘制的增量；隐藏期间浏览器可能暂停动画帧。 */
export const bindChatPersistence = () => {
  const save = () => {
    if (get().importingHistory) {
      return
    }
    for (const [id, flush] of streamFlushes) {
      flush()
      persist(id)
    }
    for (const id of unsavedSessions) {
      if (!streamFlushes.has(id)) {
        persist(id)
      }
    }
  }
  const onVisibilityChange = () => {
    if (document.visibilityState === 'hidden') {
      save()
    }
  }
  document.addEventListener('visibilitychange', onVisibilityChange)
  window.addEventListener('pagehide', save)
  return () => {
    document.removeEventListener('visibilitychange', onVisibilityChange)
    window.removeEventListener('pagehide', save)
  }
}
