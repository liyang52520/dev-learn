/**
 * 对话状态入口：对外保持稳定的导出面，内部按职责拆分在 core / persistence /
 * lifecycle / learning / send / stream / history 中，避免单文件无限膨胀。
 */
export { useChatStore } from './core'
export { bindChatPersistence, retrySaveSessions } from './persistence'
export { initChat, newChat, removeSession, renameSession, selectSession } from './lifecycle'
export {
  appendLearningNotice,
  ensureLearningSession,
  isLearningSession,
  LEARNING_SESSION_ID,
  patchLearningReply,
  startLearningReply,
} from './learning'
export {
  continueReply,
  editMessage,
  regenerateReply,
  retryUpload,
  selectMessageVersion,
  sendMessage,
  stopReply,
} from './send'
export { replaceHistory } from './history'
