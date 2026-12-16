import type { BackupRef } from '@/types/models'

import type { ConfirmOptions } from '../ConfirmDialog'

/** 备份页三个危险操作的确认文案：与页面渲染分开，页面只负责调用。 */

export function mergePrompt(branch: string): ConfirmOptions {
  return {
    title: `合并 ${branch}`,
    message:
      '合并会先保存本机改动；如果两边改了同一文件，会暂停复习并让你逐个选择保留哪一侧。\n' +
      '注意：Anki 学习状态是二进制文件，只能整份保留一侧，未选中那侧自上次同步以来的学习记录会丢失。',
    confirmText: '开始合并',
  }
}

export function overwritePrompt(branch: string): ConfirmOptions {
  return {
    title: `用 ${branch} 覆盖本机`,
    message:
      '会先提交并保留 refs/backup 安全引用，但本机文章、题库和 Anki 学习进度都会被整份替换。',
    confirmText: '覆盖本机',
    danger: true,
  }
}

export function restorePrompt(item: BackupRef): ConfirmOptions {
  return {
    title: `恢复到 ${item.name}`,
    message:
      `将回到提交 ${item.sha} 的状态。\n` +
      '恢复前会先把当前状态提交并留一个新的安全引用，这一步本身也可以回退。',
    confirmText: '恢复',
    danger: true,
  }
}
