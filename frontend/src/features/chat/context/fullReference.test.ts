import { describe, expect, it } from 'vitest'

import type { PostDetail, QuestionDetail, ReviewCard } from '@/types/models'

import { articleSource, learningSource, markdownImages, questionSource, reviewSource } from './fullReference'

const noteWithImage = {
  label: '笔记1',
  kind: 'images' as const,
  files: [{ file: '/study/topic-1/assets/note.jpg', width: 800, height: 600 }],
  html: '',
  markdown: '',
}

describe('fullReference', () => {
  it('提取 Markdown 图片并保持顺序与绝对地址', () => {
    const images = markdownImages('前文 ![图一](/study/a/1.jpg "图注") 中间 ![图二](https://x.test/2.png)')
    expect(images.map((item) => item.alt)).toEqual(['图一', '图二'])
    expect(images[0].src).toBe(`${window.location.origin}/study/a/1.jpg`)
    expect(images[1].src).toBe('https://x.test/2.png')
  })

  it('博客全文带元信息、原文与封面/正文图片', () => {
    const post = {
      meta: {
        slug: 'hello',
        title: '你好',
        dateRaw: '2026-01-01 10:00:00',
        dateIso: '2026-01-01T02:00:00Z',
        displayDate: '2026-01-01',
        displayDateTime: '2026-01-01 10:00',
        tags: ['T'],
        categories: ['C'],
        excerpt: '摘要',
        cover: '/images/cover.png',
        readingTime: 3,
        type: 'posts',
      },
      html: '<p>正文</p>',
      markdown: '正文 ![图](/images/body.png)',
      toc: [],
    } as unknown as PostDetail
    const source = articleSource(post)
    expect(source.kind).toBe('article')
    expect(source.sourceKey).toBe('article:hello')
    expect(source.text).toContain('标题：你好')
    expect(source.text).toContain('正文 ![图](/images/body.png)')
    expect(source.images?.map((item) => item.src)).toEqual([
      `${window.location.origin}/images/cover.png`,
      `${window.location.origin}/images/body.png`,
    ])
  })

  it('题目全文包含题干、要点、答案原文与笔记', () => {
    const question = {
      id: 'q1',
      no: 3,
      title: '什么是长连接',
      aliases: ['长连接是什么'],
      summary: ['要点一'],
      note: '备注一',
      answer: '<p>答案</p>',
      answerMarkdown: '答案 ![图](/study/t/ex/a.jpg)',
      notes: [
        {
          label: '笔记1',
          kind: 'markdown',
          files: [],
          html: '<p>手写</p>',
          markdown: '### 手写',
        },
        noteWithImage,
      ],
      topic: {
        id: 't',
        no: '01',
        slug: 't',
        title: '专题',
        label: '专题一',
        subtitle: '',
        accent: '#000',
        pages: 1,
        count: 1,
        firstQid: 'q1',
      },
    } as unknown as QuestionDetail
    const source = questionSource(question)
    expect(source.kind).toBe('question')
    expect(source.title).toBe('专题一 · 第 3 题')
    expect(source.text).toContain('同义题面：长连接是什么')
    expect(source.text).toContain('- 要点一')
    expect(source.text).not.toContain('手写')
    expect(source.text).toContain('答案 ![图](/study/t/ex/a.jpg)')
    expect(source.images?.map((item) => item.src)).toEqual([
      `${window.location.origin}/study/t/ex/a.jpg`,
    ])
  })

  it('复习卡片在答案未取回时不生成引用，取回后带答案（不含笔记）', () => {
    const card = {
      cardId: 1,
      qid: 'topic-1/q9',
      state: 'review',
      labels: [],
      flag: 0,
      question: {
        title: '卡片题',
        aliases: [],
        summary: [],
        note: '',
        topic: '专题一',
        topicId: 'topic-1',
        hasAnswer: true,
      },
    } as unknown as ReviewCard
    expect(reviewSource(card, '')).toBeNull()
    const source = reviewSource(card, '答案 ![图](/study/a.jpg)')
    expect(source?.kind).toBe('question')
    expect(source?.sourceKey).toBe('question:topic-1/q9')
    expect(source?.text).toContain('答案 ![图](/study/a.jpg)')
    expect(source?.images?.length).toBe(1)
  })

  it('学习卡片引用只包含问题与答案原文', () => {
    const source = learningSource({
      qid: 'topic-1/q2',
      title: '学习题',
      question: '学习题',
      answer: '回答 ![图](/study/b.jpg)',
    })
    expect(source.kind).toBe('question')
    expect(source.sourceKey).toBe('learning:topic-1/q2')
    expect(source.title).toBe('学习题')
    expect(source.text).toContain('题目：学习题')
    expect(source.text).toContain('回答 ![图](/study/b.jpg)')
    expect(source.images?.length).toBe(1)
  })
})
