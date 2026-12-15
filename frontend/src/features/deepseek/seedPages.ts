import type { WebSearchResult } from '../chat/services/api/types'

/**
 * 伪装页预置回答里引用的网页：站点名、图标、日期都照官方搜索结果块的形态准备，
 * 让「N 个网页」胶囊和右侧结果面板与真实联网回答长得一样。
 */
export type SeedPage = {
  title: string
  url: string
  site: string
  icon: string | null
  /** RFC 3339 UTC，与官方 page_age 一致 */
  age: string | null
  snippet: string
}

const icon = (domain: string) => `https://cdn.deepseek.com/site-icons/${domain}`

/** 搜索摘要密文对客户端不可解密，这里只保留 Base64 形态。 */
const CIPHER =
  'sFyGKX/Hp+7q7V1v8AdXo+Q6HsmyWXcthuJxCdZzLpZp2dy+a3i12AAczYvNfX3zcwwC9wvsl+/Taaa0CAQV/m75bpc' +
  'Q5h5saTMvhCek8bOTVUCSoTtJhEAHtwFDKixzmwFgZ2xHAwZQQ18Dj8XbmsQ8LQHxayDeKUjd2hmnDJ6i4nCaP01wq'

const cipher = (salt: number) => CIPHER.slice(salt % 24, salt % 24 + 180)

export const toResult = (page: SeedPage, salt: number): WebSearchResult => ({
  type: 'web_search_result',
  title: page.title,
  url: page.url,
  encrypted_content: cipher(salt),
  page_age: page.age,
  snippet: page.snippet,
  site_name: page.site,
  site_icon: page.icon,
})

/** 第一轮：Windows 上怎么装 OpenCode TUI。编号按数组顺序，正文引用从 1 开始。 */
export const INSTALL_PAGES: SeedPage[] = [
  {
    title: 'Intro | OpenCode',
    url: 'https://opencode.ai/docs/',
    site: 'OpenCode',
    icon: icon('opencode.ai'),
    age: '2026-11-05T16:00:00+00:00',
    snippet:
      'OpenCode is an open source AI coding agent. The easiest way to install OpenCode 1 is through the install script. Support for installing OpenCode on Windows using Bun is currently in progress.',
  },
  {
    title: 'OpenCode和oh-my-opencode安装',
    url: 'https://www.cnblogs.com/zer0Black/p/19535695',
    site: '博客园',
    icon: icon('cnblogs.com'),
    age: '2026-01-25T15:00:00+00:00',
    snippet:
      '安装 OpenCode：npm i -g opencode-ai@latest。重要！请把 npm 重置为 https://registry.npmjs.org，不要用淘宝的镜像。若报错「在此系统禁止运行脚本」，则执行 Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser。',
  },
  {
    title: 'OpenCode怎么用？OpenCode从下载到上手图文教程（保姆级，巨详细）',
    url: 'https://developer.aliyun.com/article/1758216',
    site: '阿里云开发者社区',
    icon: icon('aliyun.com'),
    age: '2026-08-24T16:00:00+00:00',
    snippet:
      'OpenCode 主要有三种使用形态，分别是终端命令行、桌面端应用和 IDE 插件。Windows 平台推荐用桌面版，安装过程非常简单：获取 exe 安装包双击启动。',
  },
  {
    title: 'Windows安装OpenCode教程',
    url: 'https://cloud.tencent.com/developer/article/2654800',
    site: '腾讯云',
    icon: icon('tencent.com'),
    age: '2026-04-13T16:00:00+00:00',
    snippet:
      '本文档适用于 Windows 64 位系统，严格要求 Node.js 版本 ≥ v22.0.0，包含「环境检查、旧版卸载、新版安装、安装验证」全流程。执行 npm install -g opencode-ai 后输入 opencode 即可启动 TUI。',
  },
  {
    title: 'OpenCode 安装攻略',
    url: 'https://bbs.huaweicloud.com/blogs/489031',
    site: '华为云社区',
    icon: icon('huaweicloud.com'),
    age: '2026-09-06T16:00:00+00:00',
    snippet:
      'Windows 用户如果用 WSL，也可以直接在 WSL 里跑上面这行命令，体验最好。装完后建议重新打开一个终端，或者执行 source ~/.bashrc，然后验证 opencode --version。注意包名是 opencode-ai，不是 opencode。',
  },
  {
    title: 'Providers | OpenCode',
    url: 'https://opencode.ai/docs/providers/',
    site: 'OpenCode',
    icon: icon('opencode.ai'),
    age: '2026-11-20T16:00:00+00:00',
    snippet:
      'Run /connect, choose a provider, and enter its credentials. Then run /models to select one of its models. OpenCode includes a provider and model catalog from models.dev.',
  },
  {
    title: 'Opencode 安装指南 — macOS、Linux 与 Windows',
    url: 'https://www.opencode.asia/zh-cn/installation/',
    site: 'opencode.asia',
    icon: icon('opencode.ai'),
    age: '2026-12-09T16:00:00+00:00',
    snippet:
      '在 Windows 上推荐使用 WSL2 以获得最佳体验。原生 Windows 安装为实验性：从 GitHub Releases 页下载 Windows 可执行文件，加入 PATH，再用 opencode --version 验证。',
  },
]

/** 第二轮：WSL 装好之后怎么继续。 */
export const WSL_PAGES: SeedPage[] = [
  {
    title: 'Opencode 快速开始 — 选择版本后五分钟运行首个会话',
    url: 'https://www.opencode.asia/zh-cn/quick-start/',
    site: 'opencode.asia',
    icon: icon('opencode.ai'),
    age: '2026-11-18T16:00:00+00:00',
    snippet:
      '安装 curl -fsSL https://opencode.ai/install | bash；也可用包管理器 npm install -g @opencode/cli。启动后输入 /connect 选择供应商，/init 初始化项目。',
  },
  {
    title: 'Releases · anomalyco/opencode',
    url: 'https://github.com/anomalyco/opencode/releases',
    site: 'GitHub',
    icon: icon('github.com'),
    age: '2026-12-10T09:12:00+00:00',
    snippet:
      'Assets: opencode-linux-x64.zip、opencode-darwin-arm64.zip、opencode-windows-x64.zip、opencode-desktop-win-x64.exe。Release notes 里注明 Windows 原生版本仍为实验性。',
  },
  {
    title: 'Providers | OpenCode',
    url: 'https://opencode.ai/docs/providers/',
    site: 'OpenCode',
    icon: icon('opencode.ai'),
    age: '2026-11-20T16:00:00+00:00',
    snippet:
      'Run /connect, choose a provider, and enter its credentials. Then run /models to select one of its models. OpenCode includes a provider and model catalog from models.dev.',
  },
  {
    title: '03-认识并安装OpenCode-跑在你电脑上的AI助手',
    url: 'https://www.cnblogs.com/CoderWade/p/22355477',
    site: '博客园',
    icon: icon('cnblogs.com'),
    age: '2026-08-08T16:00:00+00:00',
    snippet:
      '命令窗口里输入 opencode 回车，或直接双击桌面生成的图标。看到界面弹出，恭喜，安装完成！如果提示找不到命令，重新打开一个终端让 PATH 生效。',
  },
]
