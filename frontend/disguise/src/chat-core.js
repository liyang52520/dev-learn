/* 伪装页对话内核的统一出口：协议、存储与 HTTP 基础拼成 chatApi 对象，
 * 由 runtime 注册到 globalThis，其余模块只通过 chatApi 调用。
 */
import { ACCEPT_FILE_EXTS } from "@/features/chat/services/uploadExts";
import { BASE, createId, onUnauthorized } from "./chat-http";
import {
  appendBranch,
  composeQuotes,
  createReply,
  normalizeSession,
  replyText,
  selectVersion,
  stream,
  toRequestMessages,
  visibleMessages,
} from "./chat-protocol";
import {
  deleteSession,
  loadSession,
  loadSummaries,
  renameSession,
  saveSession,
  uploadFile,
  uploadOriginal,
} from "./chat-storage";

export const DisguiseChat = {
  BASE: BASE,
  createId: createId,
  normalizeSession: normalizeSession,
  visibleMessages: visibleMessages,
  appendBranch: appendBranch,
  selectVersion: selectVersion,
  createReply: createReply,
  composeQuotes: composeQuotes,
  toRequestMessages: toRequestMessages,
  replyText: replyText,
  loadSummaries: loadSummaries,
  loadSession: loadSession,
  saveSession: saveSession,
  renameSession: renameSession,
  deleteSession: deleteSession,
  uploadOriginal: uploadOriginal,
  uploadFile: uploadFile,
  stream: stream,
  onUnauthorized: onUnauthorized,
  acceptedExts: ACCEPT_FILE_EXTS,
};
