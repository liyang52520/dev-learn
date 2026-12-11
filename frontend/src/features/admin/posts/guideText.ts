/** 写作规范卡片的纯文本派生：卡片只展示缩略，不引入 Markdown 渲染器。 */

const CODE_FENCE = /```[\s\S]*?```/g
const HTML_COMMENT = /<!--[\s\S]*?-->/g
const HEADING = /^\s*#{1,6}\s/
const TABLE_ROW = /^\s*\|/
const RULE = /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/

export function guideSections(raw: string): number {
  return raw.split('\n').filter((line) => /^##\s+/.test(line)).length
}

export function guideExcerpt(raw: string, limit = 132): string {
  const plain = raw
    .replace(CODE_FENCE, ' ')
    .replace(HTML_COMMENT, ' ')
    .split('\n')
    .filter((line) => !HEADING.test(line) && !TABLE_ROW.test(line) && !RULE.test(line))
    .map((line) => line.replace(/^>\s?/, ''))
    .join(' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[`*_~]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return plain.length > limit ? `${plain.slice(0, limit)}…` : plain
}

export function formatBytes(size: number): string {
  if (size < 1024) return `${size} B`
  return `${(size / 1024).toFixed(1)} KB`
}
