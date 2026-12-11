import { describe, expect, it } from 'vitest'

import { formatBytes, guideExcerpt, guideSections } from './guideText'

const GUIDE = `# 博客写作规范

> 本目录就是博客的数据源：\`posts/\` 放已发布文章，**文件即唯一数据源**。

## 1 写作原则

正文。

### 1.1 小节

## 2 Front Matter

\`\`\`yaml
title: 示例
\`\`\`
`

describe('guideText', () => {
  it('只数二级标题', () => {
    expect(guideSections(GUIDE)).toBe(2)
  })

  it('缩略预览去掉标题、引用符号、代码块与强调标记', () => {
    const excerpt = guideExcerpt(GUIDE, 20)
    expect(excerpt).toContain('本目录就是博客的数据源')
    expect(excerpt).not.toContain('#')
    expect(excerpt).not.toContain('```')
    expect(excerpt).not.toContain('**')
    expect(excerpt.endsWith('…')).toBe(true)
  })

  it('按字节输出可读大小', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(26690)).toBe('26.1 KB')
  })
})
