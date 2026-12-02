import { fail } from '../errors'
import type { SessionFile } from '../format'
import { sessionFilesDir } from '../paths'
import type { Message, Session } from '../../types'
import { time, toAssistant, toUser } from './blocks'

export type LocalSession = {
  session: Session
  /** 本会话目录下应存在的图片：ZIP 条目名 → 文件 ID */
  images: Map<string, string>
}

/**
 * 按 id 排序还原消息树：父消息的 id 必须更小、角色交替、根为提问。
 * current_message_id 到根的路径为当前分支；其余节点默认选中 id 最大的子消息。
 */
const buildTree = (file: SessionFile): Pick<Session, 'messages' | 'rootMessageId'> => {
  const sorted = file.messages.toSorted((a, b) => a.id - b.id)
  const byId = new Map<number, Message>()
  const messages = sorted.map((message) => {
    const { id, parent_id } = message
    const parent = parent_id === null ? undefined : byId.get(parent_id)
    if (
      byId.has(id) ||
      (parent_id === null ? message.role !== 'USER' : !parent) ||
      (parent && parent.role === (message.role === 'USER' ? 'user' : 'assistant'))
    ) {
      fail('backupInvalidBranches')
    }
    const local = message.role === 'USER' ? toUser(message) : toAssistant(message)
    local.parentId = parent ? parent.id : null
    if (parent) {
      parent.selectedChildId = local.id
    }
    byId.set(id, local)
    return local
  })
  if (messages.length === 0) {
    return { messages, rootMessageId: null }
  }
  let current = byId.get(file.current_message_id) ?? fail('backupInvalidBranches')
  // 当前消息就是用户停留的位置，后面即使还有消息也不继续展开。
  current.selectedChildId = undefined
  while (current.parentId) {
    const parent = byId.get(Number(current.parentId)) ?? fail('backupInvalidBranches')
    parent.selectedChildId = current.id
    current = parent
  }
  return { messages, rootMessageId: current.id }
}

/** 转换单个会话，并列出本会话目录下需要从 ZIP 读取的图片。 */
export const toLocalSession = (file: SessionFile): LocalSession => {
  const session: Session = {
    id: file.id,
    // 空标题按「新对话」显示，导出时还原为 null。
    title: file.title ?? '',
    createdAt: time(file.inserted_at),
    updatedAt: time(file.updated_at),
    ...buildTree(file),
  }
  const images = new Map<string, string>()
  for (const message of file.messages) {
    for (const item of message.fragments) {
      if (item.type !== 'FILE') {
        continue
      }
      for (const entry of item.files) {
        if (!entry.is_image) {
          continue
        }
        // 读取端把条目名规范为 NFC，引用也按同样规则比较。
        const path = entry.export_path?.normalize('NFC')
        if (path === undefined) {
          continue
        }
        // 图片只能在本会话目录下，同一条目不能对应不同文件。
        if (
          !path.startsWith(sessionFilesDir(file.id)) ||
          (images.get(path) ?? entry.id) !== entry.id
        ) {
          fail('backupInvalidFiles')
        }
        images.set(path, entry.id)
      }
    }
  }
  return { session, images }
}
