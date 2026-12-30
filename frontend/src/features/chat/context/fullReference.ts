import type { PostDetail, QuestionDetail, ReviewCard } from '@/types/models'
import type { ImageRef, RichSource } from './richContext'

const BASE = import.meta.env.BASE_URL.replace(/\/+$/, '')
const IMAGE_RE = /!\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g

const resolveSrc = (src: string) => {
  try {
    return new URL(src, window.location.origin).href
  } catch {
    return src
  }
}

/** 提取 Markdown 里的图片地址，保留出现顺序。 */
export const markdownImages = (markdown: string): ImageRef[] =>
  Array.from(markdown.matchAll(IMAGE_RE), (match) => ({
    src: resolveSrc(match[2]),
    alt: match[1] || '图片',
  }))

const plainText = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

type QuestionLike = {
  heading: string
  title: string
  aliases: string[]
  summary: string[]
  note?: string
  answer: string
}

const questionText = (question: QuestionLike) => {
  const lines = [`题目：${question.title}`, question.heading]
  if (question.aliases.length > 0) {
    lines.push(`同义题面：${question.aliases.join('；')}`)
  }
  if (question.summary.length > 0) {
    lines.push('', '要点：', ...question.summary.map((item) => `- ${item}`))
  }
  if (question.note) {
    lines.push('', `原文备注：${question.note}`)
  }
  if (question.answer.trim()) {
    lines.push('', '答案：', question.answer.trim())
  }
  return lines.join('\n')
}

/** 博客全文：元信息 + 原始 Markdown，封面与正文图片按顺序作为附件。 */
export const articleSource = (post: PostDetail): RichSource => {
  const { meta } = post
  const header = [`标题：${meta.title}`]
  if (meta.displayDateTime) {
    header.push(`发布时间：${meta.displayDateTime}`)
  }
  if (meta.categories.length > 0) {
    header.push(`分类：${meta.categories.join(' / ')}`)
  }
  if (meta.tags.length > 0) {
    header.push(`标签：${meta.tags.join('、')}`)
  }
  if (meta.excerpt) {
    header.push(`摘要：${meta.excerpt}`)
  }
  const cover: ImageRef[] = meta.cover ? [{ src: resolveSrc(meta.cover), alt: meta.title }] : []
  return {
    kind: 'article',
    title: meta.title,
    text: `${header.join('\n')}\n\n${post.markdown.trim()}`,
    url: `${window.location.pathname}${window.location.search}`,
    sourceKey: `article:${meta.slug}`,
    images: [...cover, ...markdownImages(post.markdown)],
  }
}

/** 题目浏览页：题干、别名、要点、备注与答案原文（不含笔记）。 */
export const questionSource = (question: QuestionDetail): RichSource => ({
  kind: 'question',
  title: `${question.topic.label} · 第 ${question.no} 题`,
  text: questionText({
    heading: `专题：${question.topic.label} · 第 ${question.no} 题`,
    title: question.title,
    aliases: question.aliases,
    summary: question.summary,
    note: question.note,
    answer: question.answerMarkdown || plainText(question.answer),
  }),
  url: `${window.location.pathname}${window.location.search}`,
  sourceKey: `question:${question.topic.id}/${question.id}`,
  images: markdownImages(question.answerMarkdown),
})

/** 复习卡片（显示答案后）：题目信息 + 刚取回的答案原文（不含笔记）。 */
export const reviewSource = (card: ReviewCard, answerMarkdown: string): RichSource | null => {
  const question = card.question
  if (!question || !answerMarkdown.trim()) {
    return null
  }
  const questionId = card.qid.split('/').slice(1).join('/')
  return {
    kind: 'question',
    title: `${question.topic} · ${question.title}`,
    text: questionText({
      heading: `专题：${question.topic}`,
      title: question.title,
      aliases: question.aliases,
      summary: question.summary,
      note: question.note,
      answer: answerMarkdown,
    }),
    url: `${BASE}/study/${encodeURIComponent(question.topicId)}/${encodeURIComponent(questionId)}`,
    sourceKey: `question:${card.qid}`,
    images: markdownImages(answerMarkdown),
  }
}

/** 伪装学习页：当前这道题的问题与答案原文（不含笔记）。 */
export const learningSource = (input: {
  qid: string
  title: string
  question: string
  answer: string
}): RichSource => {
  const [topicId, ...rest] = input.qid.split('/')
  const questionId = rest.join('/')
  return {
    kind: 'question',
    title: input.title || input.question,
    text: questionText({
      heading: '来源：学习卡片',
      title: input.question || input.title,
      aliases: [],
      summary: [],
      answer: input.answer,
    }),
    url: `${BASE}/study/${encodeURIComponent(topicId)}/${encodeURIComponent(questionId)}`,
    sourceKey: `learning:${input.qid}`,
    images: markdownImages(input.answer),
  }
}
