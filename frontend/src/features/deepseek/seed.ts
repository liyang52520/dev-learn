import { createId } from '../chat/lib/id'
import type { Message } from '../chat/services/chat/types'

const FIRST_ANSWER = `在 Windows 上安装 OpenCode 的 TUI（终端界面）主要有以下几种方式。其中，**官方最推荐使用 WSL（Windows Subsystem for Linux）**，因为它能提供最佳的性能和完整的功能兼容性。

### 方式一：通过 WSL 安装（官方推荐）

这是在 Windows 上获得最完整、最稳定体验的方式。

1. **安装 WSL**：如果尚未安装，请以管理员身份打开 PowerShell，运行 \`wsl --install\`，然后根据提示重启电脑。
2. **进入 WSL 终端**：在开始菜单中打开安装好的 Linux 发行版（如 Ubuntu），或直接在终端输入 \`wsl\` 进入。
3. **运行安装脚本**：在 WSL 终端中执行官方的一键安装脚本：

\`\`\`bash
curl -fsSL https://opencode.ai/install | bash
\`\`\`

### 方式二：通过 npm 安装

此方式需要你的 Windows 系统已安装 Node.js。

\`\`\`bash
npm install -g opencode-ai@latest
\`\`\`

同样，安装后通过 \`opencode\` 命令启动。

### 需要注意

- **Bun 安装方式暂不完善**：官方文档指出，在 Windows 上通过 Bun 安装 OpenCode 的支持目前仍在开发中，因此暂时不推荐使用该方法。
- **桌面版是另一种选择**：OpenCode 也提供了独立的桌面应用程序（.exe 安装包），其功能与 TUI 版完全一致。如果你更习惯图形化操作而非命令行，可以直接从官方 Releases 页面下载安装桌面版。

安装完成后，首次运行 \`opencode\` 进入 TUI，通常需要输入 \`/connect\` 命令来连接 AI 模型提供商并配置你的 API 密钥。`

const SECOND_ANSWER =
  '好，装完在 WSL 里运行 `opencode` 就行。需要继续看后面的配置，点输入框左边的附件，我按顺序往下讲。'

/** 学习会话初始的两轮假对话：让侧栏和会话看起来像真实使用过的记录。 */
export const createLearningSeed = (): Message[] => {
  const start = Date.now() - 18 * 60 * 1000
  const firstQuestion = 'windows怎么安装opencode tui'
  const secondQuestion = '行，我先把 WSL 装上试试'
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
      createdAt: start + 20 * 1000,
      model: 'deepseek-flash',
      prefix: false,
      status: 'done',
      seed: true,
      blocks: [{ type: 'text', text: FIRST_ANSWER }],
    },
    {
      id: createId(),
      role: 'user',
      content: secondQuestion,
      userText: secondQuestion,
      files: [],
      createdAt: start + 5 * 60 * 1000,
    },
    {
      id: createId(),
      role: 'assistant',
      createdAt: start + 5 * 60 * 1000 + 15 * 1000,
      model: 'deepseek-flash',
      prefix: false,
      status: 'done',
      seed: true,
      blocks: [{ type: 'text', text: SECOND_ANSWER }],
    },
  ]
}
