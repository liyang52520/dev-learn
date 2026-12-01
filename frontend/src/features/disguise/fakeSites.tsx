/** 伪装成搜索来源的站点：笔记卡片与「N 个网页」胶囊共用。 */
export const SITES = [
  { name: 'CSDN', color: '#fc5531' },
  { name: '博客园', color: '#2b6698' },
  { name: '知乎', color: '#1772f6' },
  { name: '掘金', color: '#1e80ff' },
  { name: 'InfoQ', color: '#0b64c4' },
  { name: '开源中国', color: '#11a75c' },
  { name: '简书', color: '#ea6f5a' },
  { name: 'SegmentFault', color: '#009a61' },
  { name: 'DBAplus', color: '#2f6fdb' },
  { name: '阿里云', color: '#ff6a00' },
]

export const siteAt = (index: number) => SITES[Math.abs(index) % SITES.length]

export const fakeDate = (index: number) => {
  const pad = (value: number) => (value < 10 ? `0${value}` : String(value))
  const year = 2023 + (index % 4)
  const month = ((index * 7 + 3) % 12) + 1
  const day = ((index * 13 + 5) % 27) + 1
  return `${year}/${pad(month)}/${pad(day)}`
}

/** 站点图标用首字和品牌色伪造，避免依赖外网 favicon。 */
export const SiteBadge = ({
  site,
  className,
}: {
  site: { name: string; color: string }
  className?: string
}) => (
  <span className={className} style={{ background: site.color }} aria-hidden>
    {site.name.charAt(0)}
  </span>
)
