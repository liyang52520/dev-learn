import { memo, useEffect, useMemo, useState } from 'react'
import { ensureKatex, type Katex } from '../../services/markdown/katex'

/** renderToString 外层包裹的标签，组件自己渲染外层，这里切掉 */
const KATEX_WRAPPER = {
  inline: ['<span class="katex">', '</span>'],
  display: ['<span class="katex-display"><span class="katex">', '</span></span>'],
} as const

type MathHtmlResult = {
  html: string
  renderMode: 'katex' | 'fallback'
}

const noop = () => {}

/** KaTeX 渲染公式；出错时保留上次成功的结果（流式中公式未写完），没有则展示原文 */
const useMathHtml = (input: string, isInline: boolean): MathHtmlResult => {
  const [katex, setKatex] = useState<Katex | null>(() => {
    const current = ensureKatex()
    return current instanceof Promise ? null : current
  })
  const [lastGood, setLastGood] = useState<MathHtmlResult | null>(null)

  useEffect(() => {
    const current = ensureKatex()
    if (current instanceof Promise) {
      current.then(setKatex, noop)
    }
  }, [])

  const result = useMemo((): MathHtmlResult => {
    if (!katex) {
      return { html: input, renderMode: 'fallback' }
    }
    try {
      const [prefix, suffix] = KATEX_WRAPPER[isInline ? 'inline' : 'display']
      const html = katex
        .renderToString(input, { throwOnError: true, strict: false, displayMode: !isInline })
        .slice(prefix.length, -suffix.length)
      return { html, renderMode: 'katex' }
    } catch {
      return lastGood ?? { html: input, renderMode: 'fallback' }
    }
  }, [input, isInline, katex, lastGood])

  useEffect(() => {
    if (result.renderMode === 'katex' && result.html !== lastGood?.html) {
      setLastGood(result)
    }
  }, [result, lastGood])

  return result
}

export const MathBlock = memo(function MathBlock({ value }: { value: string }) {
  const { html, renderMode } = useMathHtml(value, false)
  if (renderMode === 'fallback') {
    return <p className="ds-markdown-paragraph">{html}</p>
  }
  return (
    <span className="katex-display ds-markdown-math">
      <span className="katex" dangerouslySetInnerHTML={{ __html: html }}></span>
    </span>
  )
})

export const InlineMath = memo(function InlineMath({ value }: { value: string }) {
  const { html, renderMode } = useMathHtml(value, true)
  if (renderMode === 'fallback') {
    return html
  }
  return <span className="katex" dangerouslySetInnerHTML={{ __html: html }}></span>
})
