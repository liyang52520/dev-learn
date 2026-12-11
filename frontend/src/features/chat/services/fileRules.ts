import type { FilePurpose } from './api/types'
import { ACCEPT_FILE_EXTS } from './uploadExts'

/** 允许上传的扩展名，按扩展名白名单过滤，清单见 uploadExts.ts */
export const ACCEPTED_EXTS = ACCEPT_FILE_EXTS
/**
 * 选择文件对话框的过滤条件。
 *
 * 只给粗粒度分组：937 个扩展名拼成 `accept` 有 5.3 KB，直接塞进 DOM 属性既浪费
 * 首屏字节也拖慢输入框渲染。`accept` 本来就只是选择器的提示，真正的白名单校验
 * 由 `isAcceptedExt` 逐个扩展名判断（含服务端复核），所以这里用通配符不会放宽实际限制。
 */
export const ACCEPT = [
  'image/*',
  'text/*',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.*',
  'application/vnd.ms-*',
  'application/zip',
  'application/json',
  'application/xml',
  'application/rtf',
  'application/epub+zip',
].join(',')

/** 文件扩展名（小写，不含点）；没有扩展名时为空 */
export const getFileExt = (name: string) => {
  const dot = name.lastIndexOf('.')
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : ''
}

export const isAcceptedExt = (name: string) => ACCEPTED_EXTS.includes(getFileExt(name))

/** 需要服务端做版面解析的文档；其余非图片文件（纯文本、代码、表格、电子书）无需解析 */
const LAYOUT_RECOGNITION_EXTS = new Set(['pdf', 'doc', 'docx', 'ppt', 'pptx'])

/** 上传时的 purpose：图片不传，PDF 与 Word、PPT 做版面解析，其余按 user_data 上传 */
export const getUploadPurpose = (name: string, isImage: boolean): FilePurpose | null => {
  if (isImage) {
    return null
  }
  return LAYOUT_RECOGNITION_EXTS.has(getFileExt(name)) ? 'rich_layout_recognition' : 'user_data'
}
