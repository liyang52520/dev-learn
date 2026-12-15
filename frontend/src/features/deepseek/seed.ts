import { createId } from '../chat/lib/id'
import type {
  ServerToolUseBlock,
  WebFetchToolResultBlock,
  WebSearchToolResultBlock,
} from '../chat/services/api/types'
import type { Message, ReplyBlock } from '../chat/services/chat/types'
import { INSTALL_PAGES, WSL_PAGES, toResult, type SeedPage } from './seedPages'

/** 假的工具调用 ID：`srvtoolu_ds_<序号>_<32 位 hex>`，与官方搜索结果块的形态一致。 */
const toolId = (index: number) =>
  `srvtoolu_ds_${String(index).padStart(2, '0')}_${createId().replace(/-/g, '')}`

const searchTool = (id: string, queries: string[]): ServerToolUseBlock => ({
  type: 'server_tool_use',
  id,
  name: 'deepseek_web_search',
  input: { action: 'search', queries },
  caller: { type: 'direct' },
  kind: 'deep_search',
})

const searchResult = (
  id: string,
  pages: SeedPage[],
  salt: number
): WebSearchToolResultBlock => ({
  type: 'web_search_tool_result',
  tool_use_id: id,
  content: pages.map((page, index) => toResult(page, salt + index)),
  kind: 'deep_search',
})

const openTool = (id: string, page: SeedPage): ServerToolUseBlock => ({
  type: 'server_tool_use',
  id,
  name: 'deepseek_web_search',
  input: { action: 'open_page', url: page.url },
  caller: { type: 'direct' },
  kind: 'deep_search',
})

const openResult = (id: string, page: SeedPage): WebFetchToolResultBlock => ({
  type: 'web_fetch_tool_result',
  tool_use_id: id,
  content: {
    type: 'web_fetch_result',
    url: page.url,
    content: {
      type: 'document',
      source: { type: 'text', media_type: 'text/plain', data: '' },
      title: page.title,
    },
    published_at: page.age,
  },
  kind: 'deep_search',
})

let salt = 0

/** 思考块：带起止时间，折叠标题才能算出「已思考（用时 N 秒）」。 */
const thinking = (text: string, startedAt: number, endedAt: number) =>
  ({
    type: 'thinking',
    thinking: text,
    signature: createId(),
    startedAt,
    endedAt,
  }) as const

/** 正文块：cite 是来源编号（从 1 开始），对应本轮搜索结果里的位置。
 *  末尾留一个空行：块与块之间按原文拼接，引用插在空行之前，标题才不会粘在上一段末尾。 */
const paragraph = (
  text: string,
  cite: number | undefined,
  pages: SeedPage[]
): ReplyBlock => {
  const page = cite === undefined ? undefined : pages[cite - 1]
  return {
    type: 'text',
    text: `${text}\n\n`,
    ...(page
      ? {
          citations: [
            {
              type: 'web_search_result_location' as const,
              url: page.url,
              title: page.title,
              cited_text: text.trim(),
              encrypted_index: '',
            },
          ],
        }
      : {}),
  }
}

/** 第一轮回答：官方文档 + 两篇上手教程，最后给出验证与登录步骤。 */
const installBlocks = (start: number): ReplyBlock[] => {
  const searchId = toolId(0)
  const openIds = [toolId(1), toolId(2), toolId(3)]
  const pages = INSTALL_PAGES
  salt += 7
  return [
    thinking(
      '用户问的是 Windows 上怎么装 OpenCode 的 TUI，不是桌面版。Windows 上有三条路：WSL2、原生二进制、npm 全局安装，官方态度是优先 WSL。先把官方文档和最近的中文教程搜一遍，确认现在的包名（opencode-ai 还是 @opencode/cli）和 Node 版本要求，别给过时的命令。',
      start,
      start + 7600
    ),
    searchTool(searchId, [
      'windows 安装 opencode tui',
      'opencode windows install wsl2 官方推荐',
      'opencode npm install -g opencode-ai node 版本',
    ]),
    searchResult(searchId, pages, salt),
    thinking(
      '搜到的信息比较一致：官方文档说 Windows 上 Bun 安装还在做，WSL 是推荐路径；博客园那篇给了 npm 源和 PowerShell 执行策略两个坑；华为云那篇强调包名是 opencode-ai。打开官方文档和两个教程确认细节。',
      start + 7900,
      start + 11200
    ),
    openTool(openIds[0], pages[0]),
    openTool(openIds[1], pages[4]),
    openTool(openIds[2], pages[6]),
    openResult(openIds[2], pages[6]),
    openResult(openIds[0], pages[0]),
    openResult(openIds[1], pages[4]),
    thinking(
      '信息够了。回答顺序按推荐程度排：WSL2 最稳，npm 最省事但依赖 Node，原生二进制和桌面版作为备选。要提醒三点：npm 包名是 opencode-ai、Bun 在 Windows 上还不完善、首次运行要 /connect 配模型。',
      start + 11800,
      start + 15300
    ),
    paragraph(
      'Windows 上装 OpenCode 的 TUI，官方现在把 **WSL2 排在第一位**：原生 Windows 版本还在实验阶段，WSL 里的 Linux 二进制才是完整功能。',
      1,
      pages
    ),
    paragraph(
      '### 方式一：WSL2 + 官方脚本（推荐）\n\n1. 管理员身份打开 PowerShell，执行 `wsl --install`，按提示重启；\n2. 重启后从开始菜单进 Ubuntu（第一次要设用户名和密码），或直接 `wsl` 进入；\n3. 在 WSL 里跑官方安装脚本：\n\n```bash\ncurl -fsSL https://opencode.ai/install | bash\n```\n\n4. 重新开一个终端（或 `source ~/.bashrc`），用 `opencode --version` 验证。',
      5,
      pages
    ),
    paragraph(
      '### 方式二：npm 全局安装（不装 WSL 的话）\n\n需要 Node.js 22 以上：\n\n```bash\nnpm i -g opencode-ai@latest\n```\n\n两个常见的坑：淘宝镜像装不上或装成残缺包，先 `npm config set registry https://registry.npmjs.org`；PowerShell 报「在此系统禁止运行脚本」，执行 `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser`。装完在项目目录里直接 `opencode` 就是 TUI 界面。',
      2,
      pages
    ),
    paragraph(
      '### 方式三：原生 Windows 或桌面版\n\n想完全不用 WSL，可以从 Releases 页下 `opencode-windows-x64.zip`，解压后把目录加进 PATH，这条路径官方标注为实验性。另外还有 `opencode-desktop-win-x64.exe` 桌面版，功能和 TUI 一致，适合不想碰命令行的情况。',
      7,
      pages
    ),
    paragraph(
      '### 装完之后\n\n首次进 TUI 不会直接能用，先在里面输入 `/connect` 选供应商（OpenCode 账号或自己的 API Key），再用 `/models` 选模型。',
      6,
      pages
    ),
  ]
}

/** 第二轮回答：WSL 装好之后接着往下走，顺带回答版本与包名的疑问。 */
const wslBlocks = (start: number): ReplyBlock[] => {
  const searchId = toolId(4)
  const openIds = [toolId(5), toolId(6)]
  const pages = WSL_PAGES
  salt += 11
  return [
    thinking(
      '用户说先把 WSL 装上试试，等于接受了方案一。下一句应该给 WSL 里的完整流程，并提前说清楚他容易踩的两件事：WSL 里装的是 Linux 版二进制、Windows 上的 npm 版本和它不是一套；还有首次启动的 /connect。搜一下当前的版本号说法，别把 V1 和 V2 的包名混着讲。',
      start,
      start + 5400
    ),
    searchTool(searchId, ['opencode wsl 安装 之后 配置', 'opencode 版本 包名 opencode-ai @opencode/cli 区别']),
    searchResult(searchId, pages, salt),
    thinking(
      'V1 是 opencode-ai，V2 换成了 @opencode/cli，两套会互相覆盖；WSL 里只装一套就够。这里提一句就行，不用展开。',
      start + 5600,
      start + 7400
    ),
    openTool(openIds[0], pages[0]),
    openTool(openIds[1], pages[2]),
    openResult(openIds[0], pages[0]),
    openResult(openIds[1], pages[2]),
    paragraph(
      '行，WSL 这条最省心。重开 Ubuntu 终端后确认一下：`wsl -l -v` 里版本是 2，然后就在 Ubuntu 里跑那行安装脚本，不要回 PowerShell 里跑——两边是两套环境，装的东西不通用。',
      1,
      pages
    ),
    paragraph(
      '装完先在 WSL 里 `opencode --version` 确认能跑，再 `cd` 到项目目录启动。想直接用 Windows 上的文件，走 `/mnt/c/Users/你的用户名/项目名`，性能比放在 WSL 自己的家目录差一些，但不用来回拷。',
      4,
      pages
    ),
    paragraph(
      '启动后第一件事是 `/connect`，选 OpenCode 账号或你自己的 Key，再用 `/models` 挑模型。有个点顺带提醒：V1 的 npm 包是 `opencode-ai`，V2 改成了 `@opencode/cli`，两套装在一起会互相覆盖，只留一套。\n\n后面的配置我按顺序往下讲：点输入框左边的附件，我抽到哪题就讲哪题。',
      3,
      pages
    ),
  ]
}

/** 学习会话初始的两轮假对话：带思考、联网搜索、网页来源与正文引用，像一段真实用过的记录。 */
export const createLearningSeed = (): Message[] => {
  const start = Date.now() - 18 * 60 * 1000
  const firstQuestion = 'windows怎么安装opencode tui'
  const secondQuestion = '行，我先把 WSL 装上试试'
  const secondAt = start + 5 * 60 * 1000
  return [
    {
      id: createId(),
      role: 'user',
      content: firstQuestion,
      userText: firstQuestion,
      files: [],
      createdAt: start,
    },
    {
      id: createId(),
      role: 'assistant',
      createdAt: start + 18 * 1000,
      model: 'deepseek-flash',
      thinking: true,
      search: true,
      prefix: false,
      status: 'done',
      seed: true,
      blocks: installBlocks(start + 19 * 1000),
      usage: {
        input_tokens: 3128,
        cache_creation_input_tokens: 0,
        cache_read_input_tokens: 0,
        output_tokens: 1294,
        server_tool_use: { web_search_requests: 1, tool_search: 3 },
      },
    },
    {
      id: createId(),
      role: 'user',
      content: secondQuestion,
      userText: secondQuestion,
      files: [],
      createdAt: secondAt,
    },
    {
      id: createId(),
      role: 'assistant',
      createdAt: secondAt + 12 * 1000,
      model: 'deepseek-flash',
      thinking: true,
      search: true,
      prefix: false,
      status: 'done',
      seed: true,
      blocks: wslBlocks(secondAt + 13 * 1000),
      usage: {
        input_tokens: 3860,
        cache_creation_input_tokens: 0,
        cache_read_input_tokens: 2944,
        output_tokens: 812,
        server_tool_use: { web_search_requests: 1, tool_search: 2 },
      },
    },
  ]
}
