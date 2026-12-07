import { describe, expect, it } from 'vitest'

// 直接读构建用的 manifest 源文件，避免测试与真实配置漂移。
import raw from '../../public/manifest.webmanifest?raw'

type Icon = { src: string; sizes: string; type: string; purpose?: string }
type Manifest = { name: string; start_url: string; display: string; icons: Icon[] }

const manifest = JSON.parse(raw) as Manifest

describe('web app manifest', () => {
  it('给出名称与启动地址', () => {
    expect(manifest.name).toBeTruthy()
    expect(manifest.start_url).toBeTruthy()
    expect(manifest.display).toBeTruthy()
  })

  it('同时声明 192 与 512 图标，满足 Chrome 的安装条件', () => {
    const sizes = manifest.icons.map((icon) => icon.sizes)
    expect(sizes).toContain('192x192')
    expect(sizes).toContain('512x512')
  })

  it('提供 maskable 图标，Android 自适应裁切不会切到角色', () => {
    expect(manifest.icons.some((icon) => icon.purpose === 'maskable')).toBe(true)
  })

  it('图标都是相对路径，子路径部署时不丢前缀', () => {
    for (const icon of manifest.icons) {
      expect(icon.src.startsWith('/')).toBe(false)
      expect(icon.type).toBe('image/png')
    }
  })
})
