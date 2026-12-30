# AGENTS.md — dev-learn 协作说明

> 本文件面向在本仓库工作的 AI 助手与新加入的人类协作者。
>
> `dev-learn` 由博客与学习题库两条内容线组成：左边写博客，右边做题库，全部由仓库里的文件驱动。
>
> **一句话：内容都在文件里，改文件就是改站点；两条内容线的最高标准分别是「让读者弄懂」和「原文可查」。**

## 怎么用这份文件

| 你要做的事 | 直接读 |
| --- | --- |
| 结构 / 命令 / 后台 / 代码约定；复习子系统 | 第一章（复习另见 `backend/data/README.md`） |
| 改 AI 对话 / 伪装学习页 / 复习页 | 1.4、1.10、1.11 |
| 接手任务、交付自检 | 第二章 |

> **分工**：本文件管项目结构、代码约定与协作流程；博客写作规则在 [`backend/data/blog/AGENTS.md`](backend/data/blog/AGENTS.md)（数据仓内，随 dev-anki 同步）。

---

## 一、这是一个什么项目

`dev-learn` 是一套文件驱动的前后端分离站点，包含博客与学习题库两条内容线：

- **博客**：`backend/data/blog/posts/*.md` 写文章；首页、归档、标签、分类、文章页由 React 渲染。
- **学习**：`backend/data/study/*.json` 存专题与题目，配套 `backend/data/study/` 下 8000 多张 PDF 原文截图。
- **后台**：`/admin` 自带本地 CMS，可新建、编辑、预览、发布文章并上传图片。
- **复习**：Anki 调度并入后端进程，学习状态放在 `backend/data/anki/`；没有 collection 时学习区仍可浏览。
- **AI 对话**：`/chat` 全页对话与页面内悬浮窗，可把博客、题目的选中文字、图片、整道题送入对话；Key 只在服务端。

没有数据库、没有外部 CMS、没有 Node 服务端。**仓库里的文件就是数据库**：改 Markdown 就是发文章，改 JSON 就是改题库，`git` 就是版本管理与发布记录。

### 1.1 架构

```
生产：浏览器 ──▶ FastAPI :8000（单进程、单 worker）
                  ├─ /api/*      JSON 接口
                  ├─ /api/chat/* DeepSeek 代理、会话文件与设置
                  ├─ /assets/*   frontend/dist 构建产物
                  ├─ /deepseek   伪装学习页（独立 Vite 入口，复用聊天组件）
                  ├─ /images、/study  原始静态资产
                  └─ 其他路径    返回 index.html（SPA 回退）

开发：浏览器 ──▶ Vite :5173 ──代理 /api、/images、/study──▶ FastAPI :8000
```

- 前后端同源：生产同端口，开发走 Vite 代理，因此**不配置 CORS**。
- uvicorn 固定 1 个 worker：Anki collection 与进程内缓存都不支持多进程。
- 首屏是空 HTML，正文由浏览器渲染；这是分离架构已接受的代价。

### 1.2 技术栈

| 层 | 选型 | 说明 |
| --- | --- | --- |
| 后端 | Python 3.12+ + FastAPI + uvicorn | 只返回 JSON；文件读写与渲染都在这里 |
| 内容解析 | `python-frontmatter` | 读写 Markdown front matter |
| 博客 Markdown | `markdown-it-py` + `mdit-py-plugins` + Pygments | GFM、公式占位、代码高亮 |
| 对话 Markdown | micromark + mdast（前端） | GFM、KaTeX、Prism 高亮与 Mermaid |
| 图片 | Pillow | 读宽高、校验上传 |
| 复习 | `anki` 包（同进程） | 调度、快照、统计 |
| 对话 | DeepSeek Messages API（后端代理）+ Zustand | 会话与附件落 `backend/data/chat` |
| 前端 | Vite + React 19 + React Router 7 | 全部页面与路由 |
| 服务端状态 | TanStack Query | key 按 feature 定义；对话模块另用 Zustand 管域内状态 |
| 编辑器 | CodeMirror 6 | 后台 Markdown 编辑 |
| 公式 | KaTeX（浏览器） | 后端只输出 `[data-tex]` 占位 |
| 样式 | CSS 变量 + 分区文件 | 暗色覆盖变量，不写两套颜色 |
| 质量门槛 | ruff / mypy / pytest；tsc / eslint / vitest / vite build | 无 CI，提交前本地跑 |

### 1.3 目录结构

```
dev-learn/
├── backend/
│   ├── pyproject.toml
│   ├── app/
│   │   ├── main.py                 # 只做装配
│   │   ├── serving.py              # 静态资产与 SPA 回退
│   │   ├── core/                   # config / paths / files（原子写）/ errors / security / logging / pagination
│   │   ├── rendering/              # markdown / plugins / toc / highlight / answers / images
│   │   ├── features/
│   │   │   ├── posts/              # 文章列表、详情、后台 CRUD、frontmatter
│   │   │   ├── blog/               # archive / tags / categories
│   │   │   ├── study/              # 专题、题目、导航、笔记
│   │   │   ├── search/             # 文章 + 题目混合检索
│   │   │   ├── auth/               # 登录、登出、登录态
│   │   │   ├── media/              # 图片上传
│   │   │   ├── review/             # 复习调度、快照、统计
│   │   │   ├── backup/             # 数据仓同步、冲突与安全引用
│   │   │   └── chat/               # DeepSeek 代理、会话与附件存储
│   │   └── tests/                  # 跨模块测试
│   ├── data/                       # 独立仓库 dev-anki（见其 README）
│   │   ├── blog/
│   │   │   ├── posts|drafts/       # 已发布文章 / 草稿
│   │   │   └── assets/images/      # 文章图片（uploads/ 为后台上传）
│   │   ├── study/                  # index.json + 专题 JSON + PDF 截图
│   │   ├── anki/                   # collection.anki2 + 快照（backups/ 不入库）
│   │   ├── auth/                   # admin.json（密码哈希）、chat.json（API Key）
│   │   └── chat/                   # 对话会话、附件与导入暂存
│   ├── scripts/
│   │   ├── dev.py                  # 一条命令起前后端
│   │   └── check_structure.py      # 结构规则检查
├── frontend/
│   ├── public/                     # 站点图标、manifest.webmanifest、头像（images/）等固定资源
│   ├── deepseek/                   # 伪装学习页的独立 Vite 入口（页面代码在 src/features/deepseek/）
│   ├── src/
│   │   ├── app/                    # App.tsx 路由表、providers、layout、404
│   │   ├── features/               # posts / blog / study / search / review / admin / chat / deepseek
│   │   ├── shared/                 # api/client、通用组件、hooks、styles
│   │   └── types/                  # api.d.ts（OpenAPI 生成）、models.ts（别名）
│   ├── vite.config.ts
│   └── package.json
├── .gitignore
└── AGENTS.md
```

### 1.4 路由地图

前端路由（`frontend/src/app/App.tsx`）：

| 路由 | 说明 |
| --- | --- |
| `/` | 首页；`?page=2` 翻页，每页 8 篇已发布文章 |
| `/posts/:slug` | 文章页：目录、阅读进度、代码复制、上一篇/下一篇 |
| `/blog/archive`、`/blog/tags`、`/blog/tags/:tag`、`/blog/categories`、`/blog/categories/:category` | 归档、标签云与筛选、分类云与筛选 |
| `/study`、`/study/:topic`、`/study/:topic/:qid` | 专题总览、专题首页（跳第一题）、三栏题目页 |
| `/review` | 复习页（专注布局，不套 Header/Footer） |
| `/chat`、`/chat/:sessionId` | 全页 AI 对话（保留站点顶栏、无页脚；侧栏只有会话列表与搜索，无设置入口） |
| `/admin`、`/admin/login`、`/admin/study`、`/admin/chat`、`/admin/backup` | 文章列表、登录、学习与统计（`?tab=stats\|bank\|settings`）、AI 设置、数据备份 |
| `/admin/edit/:type/:slug`、`/admin/preview/:type/:slug` | 编辑器、整页预览（`type` 只能是 `posts`/`drafts`） |

站点只有一个人使用，但**博客对所有人开放**：`/`、`/posts/:slug`、`/blog/**` 与它们的只读接口
（`/api/posts*`、`/api/blog/**`，仅 GET/HEAD）以及 `/images/**` 不需要登录，匿名读者看到顶栏只有
「博客」与「登录」，没有搜索、学习、AI 与设置入口，也不会挂载划词对话浮层。
**其余页面（学习、复习、AI 对话、后台）与所有写接口、题库、搜索、对话接口仍要求登录**：
未登录访问这些 React 路由会跳 `/admin/login`，登录后回到原地址。登录后站点顶栏（博客/学习页）提供博客、学习、AI 三个导航，右侧是搜索（`/` 或 `⌘K`）、
主题切换与设置菜单（进入内容后台、退出登录）；后台顶栏提供文章、学习、AI、备份四个入口，
右侧菜单返回站点或退出登录。

`/deepseek/` 是伪装学习页：`frontend/deepseek/` 只是独立 Vite 入口（最小 `index.html` + `src/main.tsx`），
页面本身由 `frontend/src/features/deepseek/` 渲染，**直接复用 `/chat` 的 React 组件与样式**
（`Sider`、`SessionView`、`MessageList`、`ChatInput`、`AssistantMessage`、`SearchPanel`、`Markdown`），
构建产物落在 `dist/deepseek`，由 `serving.py` 挂载并把 `/deepseek/**` 回退到它自己的 `index.html`，
因此刷新会话地址仍停留在该页。
左侧只有两类会话，但外观完全一致：学习会话伪装成一条普通对话混在真实会话列表里（`Session.kind = 'learning'`，
标题固定为 `windows怎么安装opencode tui`，初始带两轮关于安装 opencode 的假问答（带思考过程、联网搜索、打开网页与正文引用，底部有「N 个网页」胶囊，来源是真实可点的教程链接），不显示重命名/删除菜单），
只活在当前页面内存、不写 `/chat` 存储，且只保留最近 10 轮问答（含初始假问答），更早的在发送新题时自动裁掉；
它与真实会话一起按 `updatedAt` 排序，进入页面时刷新时间为最新所以排在最前，新建真实对话或继续真实对话后
自然下沉，在学习会话里发送/答题又会回到顶部。**进入页面先停在新建对话页（官方欢迎页 + 空输入框），
不自动打开学习会话；用户手动点侧栏里这条会话才进入答题。** 其余会话是与 `/chat` 共用同一套存储和接口的真实会话。
会话地址与官方站点同形：`/deepseek/chat` 是新建对话，`/deepseek/chat/<会话 id>` 打开某段对话（点侧栏、
首次发送创建会话都会改写地址，刷新、粘贴地址、前进/后退都按地址恢复；地址里的会话已不存在时退回新建对话页，
`/deepseek/` 也补成 `/deepseek/chat`）。学习会话的 id 是 UUID 形态的常量（`LEARNING_SESSION_ID`），
地址栏里看不出它是伪造的。`/chat` 用同一套规则（`/chat` 与 `/chat/<id>`），由 react-router 承担改写；
两条线共用 `services/chat/sessionRoute.ts` 里的解析与同步逻辑。
侧栏在伪装页使用官方布局：DeepSeek 字标 + 搜索/收起按钮同一行，下方整行「开启新对话」，分组标题右侧带筛选图标。
学习会话里同一个输入框只是换了按钮语义：附件按钮拉 `/api/review/queue` 把到期题面填进输入框（抽到的题还没评分时
再点附件不响应——再抽还是同一道题，等于让一张卡答两遍；评分成功、卡片过期或答案取不到后才放开，撤销会把这张题
拿回来并重新锁上）；发送时取
`/api/review/card-answer` 的 `answerMarkdown`，按对话 Markdown 的样式逐字输出；答案下方沿用官方回答栏的
六个图标（前四个是忘记/模糊/记得/简单，悬停显示「忘记 · 下次 N 天」，第五个撤销、第六个引用整个问题和答案），
评分写 `/api/review/answer`（写入 Anki），撤销走 `/api/review/undo`（一次评分一个撤销凭证），分享图标把
整题（问题与答案原文）送进这道题对应的真实对话，不自动发送；问题气泡的铅笔按钮改为编辑这道题
（新标签打开题库后台，预置的假历史问答没有真实题目，保持无动作）；评分成功的 `next` 自动成为下一张卡。题目有笔记时显示「N 个网页」胶囊（胶囊上是伪造的
站点图标），点击在「搜索结果」面板里渲染截图或 Markdown 笔记（`/api/review/card-answer` 的 `notes`，
宽屏在右侧、窄屏为底部弹层）：
每条结果带伪造的站点图标、站点名、日期与编号，默认收起只显示两行摘要，点击标题展开，且同时只展开一条。
其他会话是真实对话，支持多轮、SSE 流式、历史加载、新建/切换/重命名/删除、附件上传、停止生成、
重新生成、复制与消息版本切换，标题由上游模型生成；思考过程、联网搜索与网页引用按官方样式展示，
它们与 `/chat` 双向可见，学习对话本身不会出现在 `/chat`。侧栏搜索按钮或 `⌘K` 打开会话搜索弹窗。
接口返回 401（未登录或登录态过期）时会整页跳到 `/admin/login?redirect=<当前伪装页地址>`，
登录成功后直接回到伪装学习页。站点不提供伪装学习页入口，需直接访问 `/deepseek/`
（生产子路径部署时为 `/dev-learn/deepseek/`）；该静态路径不受后端登录守卫拦截，但接口仍需要登录态。

后端接口：

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/posts`、`/api/posts/{slug}` | 分页列表（不含正文）与 `{meta, html, markdown, toc, prev, next}` |
| GET | `/api/blog/archive`、`/tags`、`/tags/{tag}`、`/categories`、`/categories/{category}` | 归档与筛选 |
| GET | `/api/search?q=` | 文章 + 题目混合结果（≤16 条） |
| GET | `/api/study`、`/api/study/{topic}`、`/api/study/{topic}/{qid}` | 专题列表、专题导航、题目详情 |
| GET | `/api/review/queue`、`/stats`、`/config`、`/lapses`、`/card-answer` | 队列、统计、配置、遗忘记录、答案与笔记 |
| POST | `/api/review/answer`、`/touch`、`/undo`、`/card-action` | 评分、卡有效期续期、撤销、埋藏/暂停/标记 |
| ANY | `/api/chat/proxy/*` | DeepSeek Messages / Files 与工具接口的服务端代理（需登录） |
| GET/PUT/PATCH/DELETE | `/api/chat/storage/*` | 会话、附件与导入暂存的文件接口（需登录） |
| GET/POST | `/api/admin/chat/config` | AI Key 配置（只回「有没有」，不回显） |
| GET/POST | `/api/admin/study/config` | 每日新卡与复习上限 |
| GET | `/api/admin/study/stats`、`/api/admin/study/overview` | 学习统计与深度指标（成熟度、活跃天数、到期预测、专题进度） |
| GET/POST/PUT/DELETE | `/api/admin/study/bank/*` | 题库筛选、题目 CRUD、笔记截图上传 |
| GET/POST | `/api/admin/backup/*` | 状态、拉取、推送、合并、冲突解决、中止、覆盖、安全引用与恢复 |
| POST | `/api/admin/auth/login`、`/api/admin/auth/setup`、`/api/admin/auth/logout`；GET `/api/admin/auth/me` | 登录态 |
| GET/POST | `/api/admin/posts` | 后台文章列表与新建 |
| GET/PUT/DELETE | `/api/admin/posts/{type}/{slug}` | 读取、保存、删除（`type` 为 `posts`/`drafts`） |
| POST | `/api/admin/posts/{type}/{slug}/publish`、`/unpublish` | 发布 / 撤回（移动文件） |
| POST | `/api/admin/preview`、`/api/admin/upload` | 整页预览、图片上传 |
| GET/PUT | `/api/admin/blog/guide` | 读取 / 保存 `blog/AGENTS.md`（原子写） |
| GET | `/api/health`、`/api/docs`、`/api/openapi.json` | 存活检查与 OpenAPI 文档 |

### 1.5 数据流

**博客**：`backend/data/blog/posts/*.md` → `features/posts/repository.py`（frontmatter 解析、目录缓存）→ `features/posts/service.py`（排序、分页、上一篇/下一篇）→ `rendering/markdown.py`（Markdown → HTML + TOC）→ JSON → 前端 `HtmlContent`（KaTeX 渲染 + 代码复制事件委托）。

**题库**：`backend/data/study/index.json` → 专题列表；`backend/data/study/<id>.json` → 题目与答案 Markdown；`rendering/answers.py` 把答案 Markdown 渲染成 HTML（代码围栏 → `.code-block`、表格 → `.table-wrap`、图片 → 带图注的 `figure.pdf-img`，遗留 `<pre class='code'>` 仍兜底高亮）；`rendering/images.py` 读文件头注入 `width/height`。

**后台**：`/admin` → `/api/admin/*` → `features/posts/repository.py` 原子写（临时文件 + `os.replace`）；发布/撤回 = 在 `backend/data/blog/posts` 与 `backend/data/blog/drafts` 间移动；删除 = 移入 `backend/.trash/<type>/<时间戳>-<slug>.md`；上传 = 落 `backend/data/blog/assets/images/uploads/<年>/<月>/`，URL 仍为 `/images/uploads/…`。

**对话**：前端只请求 `/api/chat/proxy/*` 与 `/api/chat/storage/*`；代理把请求头改写后转发到 DeepSeek（注入服务端 Key，SSE 原样流回）；会话与附件由 `features/chat/storage.py` 原子写入 `backend/data/chat/`，Key 由 `features/chat/repository.py` 存 `backend/data/auth/chat.json`；全部随 dev-anki 独立仓库同步。

### 1.6 本地运行与验证

```bash
# 首次（macOS / Linux；Windows 把 python3 换成 python、.venv/bin 换成 .venv\Scripts）
cd backend && python3 -m venv .venv
.venv/bin/pip install -e .
cd ../frontend && npm install

# 开发（一条命令同时起 uvicorn :8000 与 vite :5173）
python3 backend/scripts/dev.py

# 只跑其中一边
cd backend && .venv/bin/python -m uvicorn app.main:app --reload --port 8000
cd frontend && npm run dev

# 生产构建与启动
cd frontend && npm run build
cd backend && .venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

- Node 用 LTS；`dev.py` 会自动找 npm 与 `backend/.venv` 的 Python，找不到时提示先安装 Node.js LTS。
- 全站登录：`ADMIN_PASSWORD` 环境变量优先；没有环境变量时，首次访问 `/admin/login` 由页面设置密码
  （至少 8 位，PBKDF2 哈希写 `backend/data/auth/admin.json`，随 dev-anki 数据仓同步，远端仓库必须是私有的）。登录态保留 7 天；
  连续失败会短暂锁定（`LOGIN_MAX_FAILURES` / `LOGIN_LOCK_SECONDS`）。`APP_SECRET` 用于签名登录
  cookie，生产建议显式设置，默认值只适合本机。
- 数据目录默认 `backend/data`，可用 `DEV_LEARN_DATA_DIR` 指到别处（测试/沙箱）；
  多机同步分支用 `DATA_SYNC_BRANCH` 覆盖默认的 `machine/<主机名>`。
- 生产只有一个地址：`http://127.0.0.1:8000`（Vite 的 5173 只在开发时存在）。
- AI 对话 Key：`DEEPSEEK_API_KEY` 优先；未设置时读 `/admin/chat` 保存的
  `backend/data/auth/chat.json`；两者都没有时代理返回 503。本地联调可用
  `DEEPSEEK_API_ORIGIN=http://127.0.0.1:9099` 指向假上游。

提交前必跑：

```bash
# 结构规则（行数 / 分层 / 禁用命名 / 前端直连 fetch）
python3 backend/scripts/check_structure.py

# backend（macOS / Linux）
cd backend
.venv/bin/python -m ruff check app
.venv/bin/python -m ruff format --check app
.venv/bin/python -m mypy app
.venv/bin/python -m pytest

# frontend
cd ../frontend
npm run typecheck && npm run lint && npm run test && npm run build
```

构建通过 ≠ 内容正确，构建只读真实文件，内容仍需人工打开页面看。

### 1.7 内容管理后台

1. `/admin/login` 校验密码后写入 httpOnly cookie（7 天），服务端用签名 cookie 保存登录态。
   密码来源：`ADMIN_PASSWORD` 环境变量优先；没有环境变量时，首次访问由页面通过 `POST /api/admin/auth/setup`
   设置（至少 8 位，PBKDF2 哈希写 `backend/data/auth/admin.json`），之后 `POST /api/admin/auth/login` 校验。
   站点只有一个人用，`core/security.py` 的全站守卫统一拦截：除登录/首次设置/登出/登录态、
   健康检查与 OpenAPI 文档（`/api/docs`、`/api/openapi.json`）外，所有接口都要求登录；
   **唯一例外是博客只读面**——`/api/posts*`、`/api/blog/**` 的 GET/HEAD，以及 `/images/**`
   （文章配图与头像）匿名可取，`/study/**` 截图、题库、搜索、复习、对话、后台接口一律仍需登录。
   新加接口默认落在守卫内，要公开必须同时改白名单并补 `tests/test_security.py`。
   SPA 页面由前端 `AdminGuard` 跳登录页。登录失败按 IP 计数，
   连续失败会短暂锁定。
2. `/admin` 支持「全部 / 已发布 / 草稿」筛选与关键词过滤；「新建文章」默认建在 `backend/data/blog/drafts`，文件名由标题 slug 化。
3. 编辑器字段：`title`、`date`、`tags`（逗号分隔）、`categories`（逗号分隔）、`description`、`cover`；正文用 CodeMirror，`⌘/Ctrl+S` 保存，右侧实时预览。
4. 「整页预览」复用同一渲染管线；「发布/撤回」只移动文件；「删除」移到 `backend/.trash/`。
5. 上传仅支持 png/jpeg/webp/gif、≤ 20 MB，服务端会校验真实图片头，落 `backend/data/blog/assets/images/uploads/`，返回 `/images/uploads/YYYY/MM/…`；`frontend/public/images/` 只放头像、站点图标等固定资源。
6. `/admin/study?tab=bank` 是题库后台：左栏按专题筛选 + 关键词搜索（服务端截断 400 题并提示），右侧编辑题目标题、要点、别名、备注、答案 Markdown 与笔记；笔记可传截图或写 Markdown（一条笔记二选一，标题默认「笔记1」「笔记2」递增），截图上传只落 `assets/ev/`；新增按当前专题最大题号追加，删除会清理截图并前移后续题号。读写走 `features/study/admin_service.py`，卡片同步规则见 1.10。
7. `/admin/study?tab=settings` 调每日新卡与复习上限，`?tab=stats` 看统计；`/admin/chat` 配 API Key、朗读/位置偏好与对话数据导入导出；`/admin/backup` 管 dev-anki 同步、冲突与安全引用（见 1.10）。
8. `/admin` 顶部的「文章编写规范」卡片缩略展示 `backend/data/blog/AGENTS.md`；点开弹窗默认只读预览，切到编辑可改并原子保存，保存后下一位写稿者直接读到，不需要重启或重建前端。

后台只编辑已知字段；手写在 front matter 里的额外字段会被保留，但新增字段的完整支持需同时改
`features/posts/frontmatter.py`、`features/posts/schemas.py`、`frontend/src/types/models.ts` 与编辑器组件。

### 1.8 代码约定

**分层与依赖**

1. 后端单向依赖：`router → service → repository / rendering`；`rendering` 是纯函数，不 import 业务。
2. 跨 feature 只能调用对方 `service.py` 的公共函数，不得 import 对方的 repository / router；schema 只可作为输出 DTO 复用（如 blog 复用 `PostMeta`），不得借它绕过 service。
3. 禁止 `utils.py`、`helpers.py`、`common/`、`misc/`；通用能力放进语义明确的 `core/*` 或 `shared/*`。
4. 文件读写集中在各 feature 的 `repository.py`（对话还有 `chat/storage.py`、上传有 `media/service.py`）；router 不碰文件系统。
   原子写统一走 `core/files.py`（临时名以 `.` 开头、`.tmp` 结尾，保证被数据仓 `*.tmp` 忽略）；
   不要各自拼临时文件名——裸奔的临时文件会被 `git add -A` 永久写进备份。

**规模**

5. 手写文件 ≤300 行；页面组件 ≤150 行；组件 ≤200 行；CSS ≤300 行。超出就拆 hook 或子组件。
   `features/chat` 已按域拆分（store、persistence、lifecycle、send、stream、history、view、reply），
   仅少数样式文件在 `check_structure.py` 中逐条登记豁免；新增文件一律按上面的行数上限检查。

**后端**

6. 输出模型统一继承 `ApiModel`（camelCase alias），前端 `types/api.d.ts` 由 OpenAPI 生成，禁止手改。
7. 错误统一抛 `AppError(code, message, status, fields)`，由 `main.py` 的异常处理器转成 `{error:{code,message,fields}}`。
   对话存储的 `ChatStorageError` 也用同一信封（文案表在 `chat/error_messages.py`）：前端只认 `error.message`，
   只回 `{"error": "code"}` 会让界面把整段 JSON 当错误文案显示。
8. 路径拼接一律走 `core.paths.safe_join`：拒绝 `..`、分隔符、隐藏文件与 NUL。
9. 重数据按 mtime + size 缓存；写/删/移文章后主动清缓存。题库优先读 `index.json` 的预计算检索字段。
   题库缓存返回的是**共享只读快照**，读路径不做深拷贝（`index.json` 有 7.7 MB，深拷贝约 6 ms）；
   要改题库必须走 `study/repository.mutate_topic`——复制、修改、写盘成功后才换缓存，写失败时缓存与磁盘都不动。
10. 代码块/表格在服务端包裹：`<div class="code-block"><span class="code-lang">…</span><button data-code-copy>…</button><pre class="pyg">…</pre></div>`、`<div class="table-wrap">`。前端只做事件委托，不在 hydration 后移动 DOM。
11. 公式在服务端只输出占位：`<span class="math-inline" data-tex="…">` / `<div class="math-block" data-tex="…">`，由浏览器 KaTeX 渲染。
12. 图片必须可预留尺寸：笔记截图与答案配图的 `width/height` 从文件头读取注入；缺尺寸会造成 CLS。
13. 时间：front matter 写 `YYYY-MM-DD HH:mm:ss`（Asia/Shanghai）；接口统一给 UTC ISO 与展示字符串。
14. 中文文案：读者可见文案、错误提示、后台提示全部中文。
15. URL 编码：slug / tag / category 含中文或空格，构造链接一律 `encodeURIComponent`，后端解码后再查。

**前端**

16. 页面组件只做「取数据 + 组合」；组件不直接 `fetch`，只调用所属 feature 的 `api.ts` 或 `services/`（`check_structure.py` 允许 services 目录直接 `fetch`）。
17. 服务端状态用 TanStack Query；UI 状态留在组件本地；主题与登录态用 Context（`ThemeProvider` 挂在 `app/providers.tsx`，
    不要在组件里各自 `useState`——那样顶栏切主题时编辑器不会跟着变）。对话模块内部用 Zustand 管会话、草稿与流式状态，属于该 feature 的域内状态，不向全站扩散。
18. 路由级 `React.lazy`；`Suspense` 统一用 `PageSkeleton`，避免切页白屏。
19. 样式拆在 `shared/styles/*` 与各 feature 目录下的 `*.css` / `*.module.css`，单文件 ≤300 行；暗色只覆盖 CSS 变量。
20. 大字段不要塞进列表组件的 props；题目侧栏只用 `id/no/title/aliases`，答案与笔记留在页面层。

### 1.9 不要做的事

- ❌ 重新引入 Next.js / Hexo / 任何 Node 服务端渲染。
- ❌ 手工编辑 `backend/data/study/**` 的 JSON 与截图；改题走 `/admin/study?tab=bank`，截图从后台传。
- ❌ 把 PDF 原文搬进仓库。
- ❌ 提交 `node_modules/`、`frontend/dist/`、`backend/.venv/`、`backend/.trash/`、各类缓存、`backend/data/`（独立仓库）。
- ❌ 在前端组件里读写文件或拼接后端路径。
- ❌ 在前端保存或暴露 DeepSeek API Key；对话请求只走后端代理。
- ❌ 为「以后可能用到」预留抽象；三个相似行好过一个提前的抽象。

### 1.10 复习：Anki 调度

站点本身不存学习状态。调度在 FastAPI 进程内；题面随 `/api/review/queue` 下发，答案与笔记由
`/api/review/card-answer` 返回，内容仍由本站渲染。没有 `collection.anki2` 时学习区照常浏览，
复习接口返回 503（`review_unavailable`）。

| 部分 | 位置 |
| --- | --- |
| 导入脚本 | `backend/app/features/review/importer.py`（`cd backend && .venv/bin/python -m app.features.review.importer`） |
| 学习状态 | `backend/data/anki/collection.anki2`（`backend/data` 是独立仓库 dev-anki） |
| 调度 / 快照 / 统计 | `backend/app/features/review/` |
| 复习页 | `frontend/src/features/review/` |
| 后台设置 | `/admin/study?tab=settings`、`?tab=stats` |
| 数据备份 | `backend/app/features/backup/`、`/admin/backup` |

约定：

1. 内容归站点、状态归 Anki：复习页的题面来自 `/api/review/queue`，显示答案时由
   `/api/review/card-answer` 返回答案与该题笔记；题卡头部的「笔记」按钮控制展开，宽屏在题面右侧
   紧贴显示，<1024 与移动端改为底部弹层；Anki 只负责「下一张卡 / 四个按钮文案 / 复习日志」。
   打开 collection 时会自动把全局 `fsrs` 开关置为开启（`collection.ensure_fsrs`），新机器部署无需手工设置。
2. `backend/data` 是独立仓库（remote dev-anki，主仓已忽略，细节见 `backend/data/README.md`）：
   每台机器只写自己的远端分支（默认 `machine/<主机名>`，可用 `DATA_SYNC_BRANCH` 覆盖）。服务每 10 分钟快照
   （`.colpkg`，保留 30 份），每天自动提交全部数据并推送本机分支；`/admin/backup`
   可手动推送、合并别的机器分支、逐文件解决冲突，或用对方整份覆盖本机（保留安全引用）。
   覆盖与恢复都会写 `refs/backup/*`，`/admin/backup` 可一键恢复到任一安全引用（恢复前再留一份）。
   远端地址不写死在代码里，唯一真相是数据仓 `.git/config` 的 `origin`：`/admin/backup`
   顶部可改（支持 https / ssh / `git@主机:路径` / 本地路径），保存前先探测连通性，
   连不上的地址不写入（避免备份静默失效）；换地址只改配置，不动本机历史与工作区。
3. `/api/review/answer` 直接返回下一张卡；浏览器只回 `cardId + rating + clientId`。评分返回一次性
   `undoToken`（10 分钟有效，按 `clientId` 隔离，`/api/review/undo` 校验），显示答案时调
   `/api/review/touch` 延长该卡有效期，避免长时间停留后被判过期。埋藏/暂停/标记走
   `POST /api/review/card-action`。
   **评分不受「用户思考了多久」影响，但调度队列缓存不能乱刷新**：Anki 的 `answer_card` 只核对
   *上次取卡结果*的队首，而这个缓存只在下一次 `get_queued_cards()` / `sched.counts()` 时重建。
   只要期间没人刷新，用户干等 10 分钟、另一张学习卡早就到点，评分照样成功——这是正常用法，
   不要加「先判队首」的预检查：那个检查自己就调 `get_queued_cards()`，会把本来能评的卡挤掉。
   真正要防的是统计接口：`/api/review/stats` 前端每几秒调一次，若它内部调 `sched.counts()`
   就会持续重建队列，把到点的学习卡顶回队首，让用户屏幕上这张变成 `not at top of queue`
   （HEAD 上漏成 500）。因此 `schedule.counts()` 在「有卡正在展示」时（`pending.displayed()`）
   只返回取卡时缓存的计数，队列空闲时才真去问 Anki；`answer` 保留 `InvalidInput` → 409
   `stale_card` 兜底，前端据此重取同一张卡再评一次（`rate-core.ts`），不要静默丢弃用户的评分。
   待评分快照丢失（服务重启、超过 30 分钟、别的标签页刷新过队列）时，`answer` / `touch` 会
   重建队列并用 Anki 的最新状态补评：只要这张卡仍排在队首就直接完成，只有确实不在队首才回 409，
   评分不会因为快照过期而丢失。
   学习日统一按 Anki 的换日设置（`collection` 的 `rollover`，默认凌晨 4 点）切分，热力图与活跃
   天数的 SQL 偏移由 `features/review/daytime.py` 从 `next_day_at` 推导，不要写死 4 点；前端
   热力图与暂存都用服务端 `todayKey`，不要用浏览器本地日期。
4. 写操作校验 `Origin` 同源；除博客只读接口与 `/images/**` 外，接口与静态图片都要登录态。
5. 改这块必须验：后端检查全绿，并实跑「入口 → 显示答案 → 评分 → 撤销 → 结束本轮 → 结算」；
   伪装学习页复用同一条评分与撤销链路，也要一并点一遍。
6. 任何 git 改动工作区前必须关闭 collection；备份模块统一走 `prepare_sync / close_for_sync / resume_after_sync`。
   工作区存在 `.git/MERGE_HEAD` 时 collection 拒绝打开（503 `backup_merge_pending`），避免把半合并状态当正常数据读写。
7. 题库编辑与卡片同步（`features/review/bank_sync.py`）：改题只重写 note 字段（QID/Question/Aliases/Summary/Topic/Pages），
   不碰调度状态与卡片本体；删题删除对应 note（卡片随之消失），并把后续题的 QID 逐个前移以保住它们已有的学习进度；
   新增题建新 note。卡片同步失败时不回滚题库文件，只返回「题库已保存，但卡片同步失败」提示。
8. 每日新卡与复习上限在 `/admin/study?tab=settings` 写 Anki deck 配置；复习上限是总闸门，达到后新卡也停发。
   前端统一展示共享配额（`reviewQuotaUsed`），不要把它拆成「复习数 + 新卡数」两个独立数字。

### 1.11 AI 对话

`/chat` 是全页对话，站点各页还有由划词与「追问 AI」打开的悬浮窗；两者共用同一套会话、草稿与模型代理。

| 部分 | 位置 |
| --- | --- |
| 前端 | `frontend/src/features/chat/`（移植自 chat-demo，已按域拆分） |
| 全页 | `ChatPage.tsx`、`ChatLayout.tsx`、`ChatSurface.tsx`、`app/App.tsx` |
| 会话地址 | `services/chat/sessionRoute.ts`（`/chat` 与伪装页共用的解析与双向同步）、`app/route.ts`、`features/deepseek/sessionRoute.ts` |
| 悬浮窗 | `ChatOverlay.tsx`（按需加载 `ChatDock`）、`dock/ChatDock.tsx`、`dock/dockState.ts` |
| 划词与图片入口 | `context/ChatContextBridge.tsx`、`context/contextActions.ts`、`context/usePageSelection.ts` |
| 三入口共用机制 | `services/chat/useChatBoot.ts`（会话状态选择器 + 全局副作用） |
| 学习会话 | `services/chat/learning.ts`（只在伪装页内存里，最多 10 轮） |
| 后台设置 | `/admin/chat`（`AdminChatPage.tsx`：API Key、朗读/位置、对话数据） |
| 后端 | `router_proxy.py`、`router_storage.py`、`router_settings.py`、`storage.py`、`repository.py` |
| 会话与附件 | `backend/data/chat/`（随 dev-anki 同步） |

约定：

1. Key 只在服务端：代理优先用 `DEEPSEEK_API_KEY`，未设置时读 `/admin/chat` 保存到
   `backend/data/auth/chat.json` 的值；浏览器只拿到「有没有 Key」，不接触明文。`DEEPSEEK_API_ORIGIN` 仅供本地假上游。
2. 代理只放行 `/models`、`/anthropic/v1/*`、`/v1/tools/*`，SSE 原样流回；写操作仍走登录守卫与 Origin 校验。
3. 会话与附件按 `backend/data/chat/` 落盘并随 dev-anki 仓库同步；单会话 64 MB、单附件 20 MB，超出返回 413。
4. 归属记忆只在本次页面访问的内存里：同页同题问 AI 沿用当前对话；换页或换题后下一次问 AI 重新开一段，
   并清空上一页未发送的文字、附件与引用；手动新建对话或「另起对话」后，下一条引用落到新对话。
   不持久化 `originPath`。引用直接进目标会话的输入框，永远不自动发送；
   引用卡片复用附件卡片（`FileCard`）样式，与附件排在同一横向滚动行，点卡片打开原文，
   当前会话已有内容时行末提供「另起对话」。
5. 图片入口只接受页面内 ≥120×80 的图片，按登录态取回后走上传；失败降级为图片地址引用。
   划词问 AI 会把选区覆盖到的正文图片（`.prose` / `.study-main` / `.review-panel` 内，≥120×80，按文档顺序去重、最多 12 张）与文字一起送入，按钮显示「问 AI · 含 N 张图」。
   整篇引用走 `context/fullReference.ts` + `context/richContext.ts` 同一管线：文章页头部、「追问 AI」、复习页答案阶段的「问 AI」、伪装页分享图标都把「文字引用卡片 + 图片附件」放进草稿；题目类引用只含题目与答案原文，**不含笔记**；文字上限 60,000 字符、图片最多 12 张，抓取失败/超限降级为引用末尾的文字说明；同一 `sourceKey` 已在草稿时不重复添加；匿名读者在博客页看不到「问 AI」与「编辑」。题目详情与 `card-answer` 的 `answerMarkdown`、`PostDetail.markdown` 是整篇引用的数据来源。
6. 悬浮入口：`ChatOverlay` 挂在 `SiteLayout` 与复习页上，提供划词与图片「问 AI」，命中后直接打开页面内悬浮窗；
   站点不提供右下角常驻按钮。悬浮窗属于当前页面：换页或同页换 `scopeKey`（复习页换 `cardId`）时自动关闭，
   并丢弃未发送的草稿（已发送内容仍留在会话里）。伪装页是对话内划词模式，只有当前题卡的那轮对话可以「问 AI」，
   旧题目的回答不再出现入口。全页与悬浮窗都不提供设置入口，朗读音色、位置与对话数据统一放在 `/admin/chat`。
7. 改这块必须验：前后端检查全绿，并实跑「划词 → 悬浮窗 → 发送 → 会话恢复」、题目/图片入口、
   `/chat` 全页（含 390px）与伪装学习页（含评分与 10 轮裁剪）。
8. 全页对话左侧「开启新对话」旁有会话搜索：`⌘K` / `Ctrl+K`（聊天页顶栏不再占用该组合键）打开弹窗，
   按标题与消息正文检索，结果按更新时间倒序；点结果打开会话，命中正文时滚动到对应消息。
   侧栏会话按官方的时间分组显示：今天 / 昨天 / 7 天内 / 30 天内 / 更早（`services/chat/sessionGroups.ts`，
   按本地日历天算差，只渲染有会话的组；分组变化只改这一处，`/chat` 与伪装页同时生效）。
9. 三个入口（`/chat` 全页、悬浮窗、伪装学习页）只共用**机制**：会话状态选择器与
   `bindChatPersistence` / `onUploadNotice` / `closeSearchPanel` / `stopReadAloud` / `closeMobileSider` /
   ⌘K 这些副作用统一在 `useChatBoot.ts`，三处都调它，不要再各写一份（历史上已经漏过
   `closeMobileSider` 与 ⌘K）。**外观参数必须留在各自入口里显式写**：伪装页的 `official` 侧栏、
   `Welcome mark="brand"`、`document.title`、`LOADING_TEXT`（说「会话」不说「对话」）、
   `renderExtra`/`onAttach`/`onSend` 都不进这一层——它们是伪装页的伪装面，合并进公共组件会让
   「改 `/chat` 顺手改坏伪装页」变成看不见的事故。JSX 骨架也各自持有，不做 `variant` 参数化复用。
   **`useChatBoot()` 只读 store，不发起任何请求**：会话列表的首次读取
   `useEffect(() => void initChat(), [])` 必须由每个入口自己调（`app/App.tsx`、`dock/ChatDock.tsx`、
   `features/deepseek/LearningPage.tsx` 三处）。漏掉这一行，`ready` 永远是 `false`，该入口会永久停在
   加载态——`/chat` 就因此坏过一次（重构收口时被顺手删掉，伪装页留着才正常）。
   `app/App.test.tsx` 守着这一条。
10. 新对话页的问候语由 `i18n/greeting.ts` 提供，`/chat`、伪装学习页与悬浮窗共用同一份：
   按浏览器本地时间分六个时段（5/9/12/14/18/23 点为界）随机挑一句，重新进入新对话页换一句，
   停留跨过时段边界自动换；文案不进 i18n key 表（界面语言固定 zh-CN），每句控制在 12 个字以内，
   保证 320px 宽仍能与站点标记并排一行。
11. 整篇引用携带图片时，图片按普通附件上传（Files API），引用文本里标注图片张数与失败清单；
    引用卡片新增 `article`（文章）类目，仍然复用 `FileCard` 样式与「另起对话」。伪装页分享整题与
    「对话内划词」共用同一套目标会话归属（`learningQuestionScope` 的 `qid`），切到真实对话的输入框。
    整篇引用按钮处理中只做禁用，不改文案（避免宽度变化导致布局抖动）。

### 1.12 部署到服务器

> 服务器地址、账号、密码、私钥只放在本机 SSH 配置或凭据管理器里，**不写进本文件、不写进仓库**。

生产是一台 Linux 主机：代码目录 `/var/www/dev-learn`，分支跟踪 `origin/main`；`dev-learn.service` 用 uvicorn 监听 `127.0.0.1:8000`；nginx 把站点挂在子路径 `/dev-learn/`（访问根路径会 302 过去）。部署 = 推送代码 → 服务器拉取 → 重建前端（后端有改动才重启），不涉及数据库，也不动 `backend/data`（独立仓库）。

```bash
# 1. 本地：检查全绿后提交并推送（只 add 本次改动的文件，别带临时产物）
python3 backend/scripts/check_structure.py
cd frontend && npm run typecheck && npm run lint && npm run test && cd ..
git add <本次改动的文件>
git commit -m "…" && git push origin main

# 2. 服务器：拉取最新代码（工作区必须干净，只允许快进）
cd /var/www/dev-learn
git status --short          # 必须为空
git pull --ff-only
git log --oneline -2        # HEAD 应与本地一致

# 3. 重建前端：先备份旧产物，再构建；依赖没变就不要重装
#    生产挂在子路径 /dev-learn/，构建必须带 VITE_BASE_PATH，否则产物引用 /assets/… 会白屏
cp -a frontend/dist /tmp/dist-backup-$(date +%Y%m%d-%H%M%S)
cd frontend && VITE_BASE_PATH=/dev-learn/ npm run build

# 4. 后端有改动才重启（纯静态资源更新不需要）
systemctl restart dev-learn
```

**按改动范围决定做什么**

| 改动 | 要做的事 |
| --- | --- |
| 只有 `frontend/**` | 第 3 步 |
| `backend/**`、`pyproject.toml` | 第 3 步 + 重启服务；新增依赖先进 `.venv` 安装 |
| `frontend/package.json` / lock 文件 | 先 `npm ci` 再构建 |
| 只有 `backend/data/**` | 不用构建，重启后即读取（独立仓库，同步见 1.10） |

**部署后验证**

```bash
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:8000/api/health   # 200
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1/dev-learn/       # 200
systemctl is-active dev-learn                                              # active
# 产物里的资源必须带子路径前缀（不带就是漏了 VITE_BASE_PATH，线上会白屏）
grep -o '/dev-learn/assets/[^"]*\.js' frontend/dist/index.html | head -1
```

再打开首页、文章页、`/admin/login` 确认能正常加载；前端有改动时看 `frontend/dist/assets` 的文件哈希是否已更新。构建通过 ≠ 页面正确，关键改动仍要人工点一遍。

**回滚**

- 前端：`rm -rf frontend/dist && cp -a /tmp/dist-backup-<时间戳> frontend/dist`
- 代码：工作区干净后 `git reset --hard <上一个 commit>`，再重建前端并按需重启

**红线**

- 不把服务器地址、账号、密码、私钥写进仓库或本文件。
- 不在服务器上手工改 `frontend/dist`，不手工编辑 `backend/data`。
- 构建前端不得省略 `VITE_BASE_PATH=/dev-learn/`：漏掉时 `index.html` 引用根路径 `/assets/…`，
  nginx 会把它们转发给同机的 Harness 而不是本站，表现为白屏、控制台资源 404。
- `git pull` 只走 `--ff-only`；出现分叉先查原因，不要强拉覆盖。
- 不删除 `backend/data`、`.env*` 与 `/tmp/dist-backup-*`（回滚要靠它）。

---

## 二、协作流程与交付标准

### 2.1 开工前：先定位，再追问

1. 判断任务属于哪条线：

   | 任务特征 | 归属 | 先读 |
   | --- | --- | --- |
   | 改题目、答案、截图、专题 | 题库数据 | 1.7、1.10（后台 `/admin/study?tab=bank`） |
   | 改页面、接口、样式、后台 | 站点代码 | 第一章（1.3–1.8） |
   | 换框架、加依赖、改构建 | 基础设施 | 第一章，且先与用户确认 |

2. 看清现场：`git status`；题库数量读 `backend/data/study/index.json`，不要凭记忆。改代码前先读要改的文件。
3. 需求含糊就问，一次问清：新专题、改动范围、是否动数据仓。
4. 不顺手重构：只改任务相关文件；无关问题记下来告诉用户。

### 2.2 动手时：小步、聚焦、可回退

- 一次只解决一个主题；内容改动与代码改动分开。
- 写文件用 read/edit/write，不要用 `>` / `echo` 覆盖正文。
- 改数据结构要全链路同步：schema → repository/service → 前端类型 → UI。
- 新增页面：读者侧放 `frontend/src/features/<domain>/pages/`，路由进 `App.tsx`；后台放 `features/admin/`。
- 新增接口：`features/<domain>/router_*.py`，在 `main.py` 注册；`/api/admin/*` 走登录守卫。
- 大改先给方案：结构调整、大范围删改，先说清「改哪里、为什么、影响什么」。

### 2.3 收尾：验证 + 汇报

| 你改了什么 | 必须做的验证 |
| --- | --- |
| 任何 `.py` | `ruff check` + `ruff format --check` + `mypy` + `pytest` |
| 任何 `.ts` / `.tsx` / 配置 | `npm run typecheck && npm run lint && npm run test && npm run build` |
| 题库 JSON / 截图 | 打开 `/study`、`/study/<topic>/<qid>` 核对题面、答案与截图 |
| 后台 / 接口 | `/admin/login` → 新建 → 保存 → 预览 → 发布 → 撤回 → 删除，全流程走一遍 |
| 登录边界（`core/security.py`、`AdminGuard`） | 退出登录后无痕窗口开 `/`、文章页与 `/study`：前台可读、学习区跳登录；`curl` 确认 `/api/posts`、`/api/blog/*`、`/images/**` 为 200，`/api/study`、`/api/search`、`/api/review/*`、`/api/chat/*`、`/api/admin/*` 为 401 |
| 复习页 / 学习设置 | 实跑「入口 → 显示答案 → 评分 → 撤销 → 结束本轮 → 结算」；关掉服务看降级提示 |
| 伪装学习页 / 学习会话 | 实跑「抽题 → 答案逐字输出 → 评分 → 撤销」；检查只保留最近 10 轮、笔记面板与侧栏会话搜索 |
| 会话地址（`/chat`、`/deepseek/chat`） | 点会话看地址变成 `…/<id>`、点「开启新对话」回到基路径；刷新、粘贴地址、前进/后退都恢复对应会话；删掉当前会话或访问不存在的 id 时退回新建对话页 |
| AI 对话 / 悬浮窗 / 划词 | 实跑「选中文字 → 问 AI → 发送」；换页后草稿不串页；`/chat` 与 390px 各看一眼 |
| 数据备份 / 多机同步 | 用 tmp 裸仓模拟两台机器：推送、合并、冲突选择、覆盖、安全引用；再打开 `/admin/backup` 走一遍 |
| 搜索 | 站点顶栏页面按 `/` 或 `⌘K`（`/chat` 的 `⌘K` 是会话搜索），中英文关键词各搜一次 |
| 渲染管线 / 图片尺寸 | 生产构建后看：代码块有复制按钮且无跳版；笔记图加载前后不位移 |

**在对话里汇报（不要写进文章/代码注释）**：① 改了什么（路径 + 一句话）；② 怎么验证的（命令 + 页面 + 结果）；③ 没验证/不确定的部分；④ 需要用户决策的事。

**禁止**：不擅自 `git commit` / `git push`；不擅自把草稿「发布」；不声称「已验证」而实际没跑命令、没打开页面；不把临时脚本、截图、`.wip-*` 目录留在仓库。

### 2.4 常见任务索引

| 我想…… | 看 |
| --- | --- |
| 改复习页 / 学习设置 / 调度 | 1.10、`backend/data/README.md` |
| 多机同步 / 推送 / 合并 / 覆盖 | 1.10、`backend/data/README.md` |
| 新增页面 / 组件 / 接口、改主题与响应式 | 1.3、1.8、2.2 |
| 改 AI 对话 / 悬浮窗 / 划词 | 1.11、`frontend/src/features/chat/` |
| 改伪装学习页 / 学习会话 | 1.4、1.11、`frontend/src/features/deepseek/` |
| 部署到服务器 / 回滚线上版本 | 1.12 |
| 加题 / 改题 / 传截图 / 排查题库页面报错 | 1.7、`/admin/study?tab=bank` |

### 2.5 本文件的维护

- 目录、命令、数据契约、协作流程变化时，同一次改动里同步更新本文件；博客写作规则改 `backend/data/blog/AGENTS.md`。
- 只写可复用的规范，不写一次性任务背景、对话过程、会随内容增长的清单。
- 环境信息写平台约定（macOS/Linux 用 `.venv/bin`、Windows 用 `.venv\Scripts`），不写某台机器的绝对路径；
  数量用「数十个专题 / 上千道题」这类范围，不写会频繁变化的精确值。
- 本文件超过 ~64 KB 会被工具截断；新增规则时先压缩旧表述。

## 三、一句话总结

> **项目**：文件即数据库——`backend/data/blog/` 是文章与文章图片，`backend/data/study/` 是题库与截图，`frontend/public/images/` 只放头像、图标等固定资源；FastAPI 只出 JSON，React 负责页面。
>
> **题库**：题干、答案、代码、截图逐字照录、以图为证；改题与传图统一走 `/admin/study?tab=bank`，改完打开题目页核对。
>
> **交付**：后端与前端检查全部跑过，相关页面打开过，改动与未验证项说清楚；不擅自提交、发布、外推。
