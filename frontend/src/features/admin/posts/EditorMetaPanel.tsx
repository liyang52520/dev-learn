import type { FrontMatter } from '@/types/models'

type Props = {
  front: FrontMatter
  slug: string
  bodyLength: number
  onChange: (patch: Partial<FrontMatter>) => void
}

function splitTerms(value: string): string[] {
  return value
    .split(/[,，]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

// front matter 存 "YYYY-MM-DD HH:mm:ss"，datetime-local 用 "YYYY-MM-DDTHH:mm:ss"。
const DATE_PATTERN = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2})(?::(\d{2}))?)?$/

function toInputValue(value: string): string {
  const match = value.trim().match(DATE_PATTERN)
  if (!match) return ''
  const [, date, time = '00:00', seconds = '00'] = match
  return `${date}T${time}:${seconds}`
}

function fromInputValue(value: string): string {
  const match = value.match(DATE_PATTERN)
  if (!match) return ''
  const [, date, time = '00:00', seconds = '00'] = match
  return `${date} ${time}:${seconds}`
}

export function EditorMetaPanel({ front, slug, bodyLength, onChange }: Props) {
  return (
    <aside className="editor-meta">
      <p className="editor-panel-title">文章信息</p>
      <label className="admin-field">
        <span>标题</span>
        <input value={front.title} onChange={(event) => onChange({ title: event.target.value })} />
      </label>
      <label className="admin-field">
        <span>日期</span>
        <input
          type="datetime-local"
          step="1"
          value={toInputValue(front.date)}
          onChange={(event) => onChange({ date: fromInputValue(event.target.value) })}
        />
      </label>
      <label className="admin-field">
        <span>标签（逗号分隔）</span>
        <input
          value={front.tags.join(', ')}
          onChange={(event) => onChange({ tags: splitTerms(event.target.value) })}
        />
      </label>
      <label className="admin-field">
        <span>分类（逗号分隔）</span>
        <input
          value={front.categories.join(', ')}
          onChange={(event) => onChange({ categories: splitTerms(event.target.value) })}
        />
      </label>
      <label className="admin-field">
        <span>摘要</span>
        <textarea
          rows={3}
          value={front.description}
          onChange={(event) => onChange({ description: event.target.value })}
        />
      </label>
      <label className="admin-field">
        <span>封面图 URL</span>
        <input value={front.cover} onChange={(event) => onChange({ cover: event.target.value })} />
      </label>
      <div className="editor-meta-foot">
        <span>文件名：{slug}.md</span>
        <span>正文 {bodyLength} 字符</span>
      </div>
    </aside>
  )
}
