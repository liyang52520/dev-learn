type BrandMarkProps = {
  className?: string
}

/** 部署在子路径时（如 /dev-learn/），静态资源也要带上同一前缀。 */
const BASE = import.meta.env.BASE_URL.replace(/\/+$/, '')

// 站点标记：与浏览器标签页图标同源，public/brand-mark.png 由 frontend/assets 的插画裁出。
// 图标自带深色圆角底，样式里不要再叠加圆角或蓝色光晕。
export function BrandMark({ className }: BrandMarkProps) {
  return (
    <img
      className={className}
      src={`${BASE}/brand-mark.png`}
      alt=""
      width={160}
      height={160}
      decoding="async"
    />
  )
}
