<div align="center">

# dev-learn

**文件驱动的个人站点：博客、学习、AI 对话**

文章是 Markdown，题库是 JSON。没有数据库，也没有外部 CMS。

<p>
<img alt="Python" src="https://img.shields.io/badge/Python-3.12+-3776AB?logo=python&logoColor=white" />
<img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white" />
<img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" />
<img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" />
<img alt="Vite" src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" />
</p>

<img src="docs/screenshots/home.png" alt="首页" width="100%" />

</div>

---

## 项目简介

dev-learn 是一个前后端分离的个人站点，主要包含三部分：

- **博客**：用 Markdown 写文章，支持归档、标签、分类、目录和全文搜索。
- **学习**：按专题组织的面试题库，题干、答案和笔记在同一页读完。
- **AI 对话**：接入 DeepSeek 的对话页，支持划词提问、网页引用和页面内悬浮窗。

站点按单人使用设计，除登录页外所有页面都需要登录。文章、题目和学习记录都以文件形式保存在磁盘上，后台可以直接编辑、预览、发布和备份。

## 仓库说明

代码和内容分开存放：

| 仓库 | 内容 |
| --- | --- |
| 本仓库 | 后端、前端、脚本与维护文档 |
| 私有数据仓库 | `backend/data/`：文章、题目、笔记、复习记录和对话 |

克隆本仓库后启动的站点是空的，需要自己添加文章和题目。作者本地的题库与文章不在开源范围内。

## 截图

> 以下截图使用作者本地数据，仅用于展示界面。

### 学习

<div align="center">
<img src="docs/screenshots/study.png" alt="专题总览" width="100%" />
<p><em>专题总览：按主题分组，顶部显示今日复习进度</em></p>
</div>

<div align="center">
<img src="docs/screenshots/question.png" alt="题目页" width="100%" />
<p><em>题目页：左侧题单，中间题干与答案，右侧笔记</em></p>
</div>

### 复习

<div align="center">
<img src="docs/screenshots/review.png" alt="复习页" width="100%" />
<p><em>显示答案后给出四档评分和下次复习间隔</em></p>
</div>

### AI 对话

<div align="center">
<img src="docs/screenshots/chat.png" alt="AI 对话" width="100%" />
<p><em>思考过程、联网搜索和网页引用按 DeepSeek 官网的样式展示</em></p>
</div>

### 后台

<div align="center">
<img src="docs/screenshots/admin-bank.png" alt="题库后台" width="100%" />
<p><em>题库后台：编辑题目和笔记，并同步复习卡片</em></p>
</div>

## 功能

| 模块 | 说明 |
| --- | --- |
| 博客 | Markdown + front matter；首页、归档、标签、分类、搜索、目录、阅读进度、代码复制 |
| 学习 | 题目按专题组织，支持全文搜索与筛选；题干、答案、代码、表格和图片都由 Markdown 渲染 |
| 笔记 | 每道题可以添加多组笔记，截图或 Markdown 二选一；复习时宽屏在右侧，窄屏为底部弹层 |
| 复习 | 内置 Anki 调度（FSRS）；四档评分、撤销、埋藏、暂停、标记，以及进度统计与到期预测 |
| AI 对话 | 全页对话与页面内悬浮窗；选中文字或图片可带入对话，DeepSeek Key 只放在服务端 |
| 后台 | `/admin` 管理文章，`/admin/study` 管理题库与复习设置，`/admin/backup` 备份数据 |

## 技术栈

| 层 | 选型 | 说明 |
| --- | --- | --- |
| 后端 | Python 3.12+ · FastAPI · uvicorn | 只输出 JSON；单进程、单 worker |
| 内容解析 | python-frontmatter · markdown-it-py · Pygments | Markdown → HTML + 目录 + 高亮 |
| 图片 | Pillow | 校验上传、读取宽高，避免图片加载时页面跳动 |
| 复习 | anki（同进程） | FSRS 调度、快照与统计 |
| 前端 | Vite · React 19 · React Router 7 | 全站路由与页面 |
| 服务端状态 | TanStack Query | 按功能模块定义 key，不使用全局 store |
| 编辑器 | CodeMirror 6 | 后台 Markdown 编辑与实时预览 |
| 公式 | KaTeX | 服务端输出占位，浏览器负责渲染 |

## 架构

```
生产：浏览器 ──▶ FastAPI :8000（单进程、单 worker）
                  ├─ /api/*      JSON 接口
                  ├─ /api/chat/* DeepSeek 代理与会话存储
                  ├─ /assets/*   前端构建产物
                  ├─ /images、/study  文章图片与笔记截图
                  └─ 其他路径     返回 index.html（SPA 回退）

开发：浏览器 ──▶ Vite :5173 ──代理 /api、/images、/study──▶ FastAPI :8000
```

前后端同源，所以不需要配置 CORS。uvicorn 固定为一个 worker，因为 Anki collection 和进程内缓存都不支持多进程。

## 快速开始

```bash
# 1. 安装后端依赖
cd backend
python3 -m venv .venv
.venv/bin/pip install -e .

# 2. 安装前端依赖
cd ../frontend
npm install

# 3. 同时启动前后端
cd ..
python3 backend/scripts/dev.py
```

打开 `http://127.0.0.1:5173`，首次访问需要设置访问密码（至少 8 位），之后所有页面都需要登录。

登录后可以到 `/admin` 新建第一篇文章。题库默认为空，可以在 `/admin/study?tab=bank` 逐题添加，或按 `skills/study-bank/` 的格式导入。

> Windows 将 `.venv/bin/pip` 换成 `.venv/Scripts/pip` 即可。

### 构建与运行

```bash
cd frontend && npm run build
cd ../backend && .venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

构建产物由 FastAPI 直接托管，对外只需要一个端口。部署到子路径时，构建需要带上 `VITE_BASE_PATH`。

### 环境变量

| 变量 | 作用 |
| --- | --- |
| `ADMIN_PASSWORD` | 访问密码；不设置时，由首次访问的页面设置并保存为哈希 |
| `DEEPSEEK_API_KEY` | AI 对话的服务端 Key，未设置时代理返回 503 |
| `DEEPSEEK_API_ORIGIN` | 仅本地联调时指向模拟的上游服务 |
| `APP_SECRET` | 登录态签名密钥，生产环境务必替换 |
| `DATA_SYNC_BRANCH` | `backend/data` 多机同步时使用的分支名 |

## 数据目录

```
backend/data/                       # 独立私有仓库，本仓库不跟踪
├── blog/
│   ├── posts/  drafts/             # 已发布文章 / 草稿
│   └── assets/images/              # 文章图片（uploads/ 为后台上传）
├── study/
│   ├── index.json                  # 专题索引
│   ├── <topic>.json                # 题目、答案与笔记
│   └── topic-*/assets/             # 笔记截图（ev/）与正文配图（img/）
├── anki/                           # collection.anki2、快照与安全引用
└── chat/                           # AI 会话、附件与导入暂存
```

- 这些目录不在本仓库中，需要自己创建，或从自己的备份恢复。
- 发布或撤回文章，只是在 `posts` 和 `drafts` 之间移动文件；删除会移入 `backend/.trash/`。
- 内容归站点，学习状态归 Anki。换一台机器时同步 `backend/data` 即可，题目和复习进度都不会丢。
- 所有写入都通过后台接口或脚本完成，不建议手工拼 front matter。

## 目录结构

```
dev-learn/
├── backend/
│   ├── app/
│   │   ├── core/          # 配置、路径、错误、安全、日志
│   │   ├── rendering/     # Markdown、目录、高亮、答案与图片
│   │   └── features/      # posts / blog / study / search / auth / media / review / chat
│   └── scripts/           # dev.py、check_structure.py
├── frontend/
│   ├── src/app/           # 路由表、Providers、布局
│   ├── src/features/      # posts / blog / study / review / admin / chat / disguise
│   ├── src/shared/        # API 客户端、通用组件、hooks、样式
│   └── src/types/         # OpenAPI 生成的类型
├── skills/                # 博客写作与题库维护的规范
└── AGENTS.md              # 结构、约定与协作流程
```

## 开发检查

```bash
# 结构规则（行数、分层、命名、前端直连 fetch）
python3 backend/scripts/check_structure.py

# 后端
cd backend
.venv/bin/python -m ruff check app
.venv/bin/python -m ruff format --check app
.venv/bin/python -m mypy app
.venv/bin/python -m pytest

# 前端
cd ../frontend
npm run typecheck && npm run lint && npm run test && npm run build
```

## 文档

- [`AGENTS.md`](AGENTS.md)：项目结构、代码约定、接口地图与部署流程
- [`skills/blog-writing/SKILL.md`](skills/blog-writing/SKILL.md)：写文章与维护 front matter
- [`skills/study-bank/SKILL.md`](skills/study-bank/SKILL.md)：题库结构、抽取流水线与加题流程

---

<div align="center">
<sub>YG's Blog · 记录技术，也记录日子</sub>
</div>
