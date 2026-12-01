import logo from './deepseek-logo.svg?raw'

/** DeepSeek 官方字标：内联 SVG，颜色跟随主题的品牌色变量。 */
export const DeepSeekLogo = ({ className }: { className?: string }) => (
  <span
    className={className}
    aria-hidden
    dangerouslySetInnerHTML={{ __html: logo }}
  />
)
