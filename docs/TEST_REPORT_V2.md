# 智能待办助手 - 测试报告 V2

> 审查日期：2026-02-28
> 审查范围：后端 Golang 代码 + 前端 React/TypeScript 代码
> 对照文档：PRD.md

---

## 1. 功能覆盖检查

| # | 功能模块 | 说明 | 后端状态 | 前端状态 | 备注 |
|---|----------|------|----------|----------|------|
| 1 | 任务管理（CRUD） | 创建、编辑、删除、完成待办事项 | ✅ 已实现 | ⚠️ 部分实现 | 前端有创建（自然语言）和删除，但缺少编辑功能；状态切换已实现 |
| 2 | 自然语言输入 | 支持自然语言创建任务 | ⚠️ 部分实现 | ⚠️ 部分实现 | 后端 `/api/ai/parse` 仅用关键词匹配（非真正 AI），前端输入框存在但未调用 parse API，仅直接创建纯文本任务 |
| 3 | AI 智能分类 | 根据内容自动打标签 | ❌ 未实现 | ❌ 未实现 | PRD 要求 `POST /api/ai/classify`，后端未注册该路由，前端无对应调用 |
| 4 | 优先级建议 | AI 根据截止时间和内容建议优先级 | ❌ 未实现 | ❌ 未实现 | PRD 要求 `POST /api/ai/suggest-priority`，后端未注册该路由，前端无对应调用 |
| 5 | 智能提醒 | 根据截止时间推送提醒 | ❌ 未实现 | ❌ 未实现 | 后端无提醒相关逻辑，前端无浏览器通知功能 |
| 6 | 任务看板 | 以看板视图展示任务 | N/A（纯前端视图） | ✅ 已实现 | 三列看板已实现，可按钮移动任务状态，但不支持拖拽 |
| 7 | 统计报告 | 展示任务完成率、分类分布等图表 | ⚠️ 部分实现 | ⚠️ 部分实现 | 后端仅有 `/api/stats/summary`，缺少 `/api/stats/trend`；前端有分类柱状图、优先级饼图、状态饼图，但缺少完成率折线图（按日/周/月），且全部使用 mock 数据 |
| 8 | 用户认证 | 登录/注册 | ⚠️ 部分实现 | ❌ 未实现 | 后端有 register/login 接口，但缺少 logout 接口；前端完全没有登录/注册页面 |
| 9 | 设置页 | 提醒方式、个人信息修改 | ❌ 未实现 | ❌ 未实现 | PRD 规划了 `/settings` 页面，前后端均未实现 |

### 小结

- **已完整实现：** 任务 CRUD 后端、看板视图前端
- **部分实现：** 自然语言输入、统计报告、用户认证
- **未实现：** AI 智能分类、优先级建议、智能提醒、设置页、登录/注册前端页面

---

## 2. 前后端接口一致性

### 2.1 路由对照表

| PRD 接口 | 后端路由 | 前端调用 | 一致性 |
|----------|----------|----------|--------|
| `POST /api/auth/register` | ✅ `main.go:33` | ❌ 前端无调用 | 缺前端 |
| `POST /api/auth/login` | ✅ `main.go:34` | ❌ 前端无调用 | 缺前端 |
| `POST /api/auth/logout` | ❌ 后端未实现 | ❌ 前端无调用 | 均缺 |
| `GET /api/todos` | ✅ `main.go:40` | ✅ `api.ts:136` `fetchTodos` | 匹配 |
| `POST /api/todos` | ✅ `main.go:41` | ✅ `api.ts:141` `createTodo` | 匹配 |
| `PUT /api/todos/:id` | ✅ `main.go:42` | ✅ `api.ts:142` `updateTodo` | 匹配 |
| `DELETE /api/todos/:id` | ✅ `main.go:43` | ✅ `api.ts:144` `deleteTodo` | 匹配 |
| `PATCH /api/todos/:id/complete` | ✅ `main.go:44` | ✅ `api.ts:145` `completeTodo` | 匹配 |
| `POST /api/ai/parse` | ✅ `main.go:46` | ✅ `api.ts:147` `parseNaturalLanguage` | 匹配 |
| `POST /api/ai/suggest-priority` | ❌ 后端未实现 | ❌ 前端无调用 | 均缺 |
| `POST /api/ai/classify` | ❌ 后端未实现 | ❌ 前端无调用 | 均缺 |
| `GET /api/stats/summary` | ✅ `main.go:47` | ❌ 前端未调用（使用 mock） | 缺前端调用 |
| `GET /api/stats/trend` | ❌ 后端未实现 | ❌ 前端无调用 | 均缺 |

### 2.2 数据结构一致性分析

#### 关键问题：`id` 类型不匹配

| 位置 | 字段 | 类型 | 文件/行号 |
|------|------|------|-----------|
| PRD 数据模型 | `id` | UUID (string) | PRD.md |
| 后端 Todo model | `ID` | `string` | `models/models.go:13` |
| 前端 Todo interface | `id` | `number` | `api.ts:16` |
| 前端 MOCK_TODOS | `id` | `1, 2, 3...`（数字） | `api.ts:31-133` |
| 前端 handleDelete/moveTask 等 | `id` 参数 | `number` | `Home.tsx:78`, `Kanban.tsx:26` |

**严重程度：高。** 后端生成的 ID 是时间戳拼接的字符串（如 `"20260228100000123456"`），前端期望 `number` 类型。对接真实 API 后，所有通过 `id` 进行的操作（更新、删除、完成、状态切换）都将出错。

#### 其他字段差异

| 字段 | 后端类型/值 | 前端类型/值 | 问题 |
|------|------------|------------|------|
| `tags` | `string`（单一字符串）`models.go:20` | `string[]`（数组）`api.ts:21` | 后端用 string 存储 tags，前端期望 string 数组。序列化/反序列化会出错 |
| `status` 枚举值 | `"todo"` / `"in_progress"` / `"done"` | `"pending"` / `"in_progress"` / `"done"` | 后端默认值和 CompleteTodo 使用 `"todo"`，前端使用 `"pending"`，**状态不匹配** |
| `category` | 英文值：`"work"`, `"personal"`, `"study"`, `"health"` | 中文值：`"工作"`, `"生活"`, `"学习"`, `"健康"` | 分类值中英不一致，筛选会失效 |
| `user_id` | 后端返回 `json:"user_id"` | 前端 Todo 接口未定义 `user_id` | 前端缺少该字段定义 |

---

## 3. 代码质量问题

### 3.1 Bug

| # | 严重程度 | 文件 | 行号 | 描述 |
|---|----------|------|------|------|
| B1 | **严重** | `api.ts` | 16 | `id: number` 应为 `id: string`，与后端 UUID/string ID 不匹配 |
| B2 | **严重** | `api.ts` | 20 | `status: 'pending'` 应为 `'todo'`，与后端枚举值 `"todo"` 不一致 |
| B3 | **严重** | `models/models.go` | 20 | `Tags` 定义为 `string` 而非 `[]string` 或 JSON 类型，与 PRD 中的 `string[]` 不符 |
| B4 | **中等** | `handlers/todos.go` | 143 | `CompleteTodo` 中 `now := time.Time{}` 创建了零值 Time 但从未使用（第 148 行 `_ = now`），这是无效代码 |
| B5 | **中等** | `handlers/auth.go` | 27-29 | `generateID()` 使用 `time.Now()` 拼接生成 ID，在高并发下可能产生重复 ID。应使用 UUID 库 |
| B6 | **低** | `Home.tsx` | 62 | `handleNlSubmit` 中 `id: Date.now()` 生成数字 ID，与后端字符串 ID 格式冲突 |
| B7 | **低** | `Kanban.tsx` | 75 | `col.key === 'in_progress' ? 'pending' : 'in_progress'` - 从"已完成"向左移动会到"进行中"，但后端状态是 `todo` 不是 `pending` |

### 3.2 安全隐患

| # | 严重程度 | 文件 | 行号 | 描述 |
|---|----------|------|------|------|
| S1 | **高** | `config/config.go` | 12 | JWT 密钥硬编码默认值 `"todo-assistant-secret-key-2024"`，生产环境如未设置环境变量将使用此弱密钥 |
| S2 | **中** | `handlers/auth.go` | 21 | JWT token 过期时间为 72 小时（3天），过长。建议 24 小时以内，并配合 refresh token 机制 |
| S3 | **中** | `main.go` | 22 | CORS `AllowOrigins` 硬编码为 `http://localhost:5173`，生产部署时需要配置为实际域名 |
| S4 | **低** | `handlers/todos.go` | 86-107 | `UpdateTodo` 未校验 `status`、`priority` 等字段的合法值，可传入任意字符串 |
| S5 | **低** | `api.ts` | 8 | token 存储在 localStorage 中，容易受 XSS 攻击。建议使用 httpOnly cookie |

### 3.3 逻辑问题

| # | 文件 | 行号 | 描述 |
|---|------|------|------|
| L1 | `handlers/ai.go` | 19-66 | AI 解析完全基于关键词匹配，仅支持英文关键词（如 `"meeting"`, `"urgent"`），但产品面向中文用户，中文输入将无法匹配任何分类和优先级 |
| L2 | `handlers/todos.go` | 141-155 | `CompleteTodo` 将已完成任务切回 `"todo"` 状态，但看板有三种状态（todo/in_progress/done），切回 `"todo"` 跳过了 `"in_progress"` |
| L3 | `Home.tsx` | 58-76 | 自然语言输入未调用后端 `/api/ai/parse` 接口，直接将原文作为标题创建任务，丧失了"自然语言解析"的核心价值 |
| L4 | `Stats.tsx` | 20-58 | 所有统计图表数据来源于 `MOCK_TODOS` 常量，每次渲染结果完全相同，不会随用户操作而变化（即使在 Home/Kanban 页面修改了任务状态） |
| L5 | `Home.tsx`/`Kanban.tsx` | 各处 | Home 和 Kanban 各自独立维护 `useState(MOCK_TODOS)`，两个页面的数据互不同步 |

---

## 4. 前后端对接缺口

当前前端全部使用 `MOCK_TODOS` 硬编码数据。要完整对接真实后端 API，需要以下改动：

### 4.1 前端必须改动

| # | 改动项 | 涉及文件 | 具体内容 |
|---|--------|----------|----------|
| 1 | **修改 Todo.id 类型** | `api.ts` | 将 `id: number` 改为 `id: string`，并全局替换所有以 `id: number` 为参数的函数签名 |
| 2 | **修改 status 枚举值** | `api.ts`, `Home.tsx`, `Kanban.tsx` | 将 `'pending'` 改为 `'todo'`，或后端改为使用 `'pending'` |
| 3 | **修改 tags 类型** | `api.ts` 或后端 | 前端 `tags: string[]` 与后端 `tags: string` 不一致，需要统一。建议后端改为 JSON 存储 |
| 4 | **修改 category 值** | `Home.tsx`, `Kanban.tsx`, `Stats.tsx` | 前端使用中文分类（工作/生活/学习/健康），后端使用英文（work/personal/study/health），需统一映射 |
| 5 | **新增登录/注册页面** | 新建 `Auth.tsx` | 实现邮箱+密码登录/注册表单，调用 `/api/auth/register` 和 `/api/auth/login`，将 token 存储后跳转主页 |
| 6 | **新增认证状态管理** | `App.tsx`, 新建 context | 添加全局认证状态（是否已登录、当前用户），未登录时重定向到登录页 |
| 7 | **Home 页对接真实 API** | `Home.tsx` | 用 `fetchTodos` 替换 `MOCK_TODOS`；`handleNlSubmit` 先调用 `parseNaturalLanguage` 解析再调用 `createTodo`；`handleDelete` 调用 `deleteTodo`；`handleToggleStatus` 调用 `completeTodo` 或 `updateTodo` |
| 8 | **Kanban 页对接真实 API** | `Kanban.tsx` | 用 `fetchTodos` 获取数据；`moveTask` 调用 `updateTodo` 更新状态 |
| 9 | **Stats 页对接真实 API** | `Stats.tsx` | 调用 `/api/stats/summary` 获取统计数据，替换 mock 计算逻辑 |
| 10 | **统一数据状态** | 全局状态管理 | Home、Kanban、Stats 共享同一份 todos 数据（建议使用 React Context 或状态管理库如 Zustand） |
| 11 | **添加错误处理** | 所有 API 调用处 | 网络错误、401 未授权（token 过期自动跳转登录）、服务端错误的统一处理 |
| 12 | **配置 API 代理** | `vite.config.ts` | 确保开发环境下 `/api` 请求代理到后端 `http://localhost:8080` |

### 4.2 后端必须改动

| # | 改动项 | 涉及文件 | 具体内容 |
|---|--------|----------|----------|
| 1 | **添加 logout 接口** | `main.go`, `handlers/auth.go` | 实现 `POST /api/auth/logout`（可采用 token 黑名单或仅前端清除 token） |
| 2 | **Tags 改为 JSON 存储** | `models/models.go` | `Tags` 字段改为使用 GORM 的 JSON 类型或自定义 serializer，使其序列化为 `string[]` |
| 3 | **统一 status 枚举值** | `handlers/todos.go` | 确认并文档化 status 的合法值，建议统一为 `todo` / `in_progress` / `done` |
| 4 | **实现 AI classify 接口** | `handlers/ai.go`, `main.go` | 添加 `POST /api/ai/classify` 路由和处理器 |
| 5 | **实现 AI suggest-priority 接口** | `handlers/ai.go`, `main.go` | 添加 `POST /api/ai/suggest-priority` 路由和处理器 |
| 6 | **实现 stats/trend 接口** | `handlers/stats.go`, `main.go` | 添加 `GET /api/stats/trend` 路由和处理器 |
| 7 | **使用 UUID 库** | `handlers/auth.go` | 将 `generateID()` 改为使用 `github.com/google/uuid` 生成真正的 UUID |
| 8 | **AI 解析支持中文** | `handlers/ai.go` | 添加中文关键词映射（如 "会议"、"紧急"、"学习" 等），或接入真正的 NLP/LLM 服务 |

---

## 5. 改进建议 (Top 3)

### 建议一：统一前后端数据契约，解决 ID/status/tags/category 不一致问题

**优先级：最高**

当前前后端在 `id` 类型（number vs string）、`status` 枚举值（pending vs todo）、`tags` 类型（string[] vs string）、`category` 值（中文 vs 英文）四处关键数据结构上存在不一致。这些不一致意味着即使前端改为调用真实 API，数据也无法正确流通。

**建议：** 创建共享的接口规范文档（如 OpenAPI/Swagger），前后端严格按照规范开发。具体来说：
- `id` 统一为 `string` (UUID)
- `status` 统一为 `todo` / `in_progress` / `done`
- `tags` 后端改为 JSON 数组存储
- `category` 统一为英文键值，前端做中文显示映射

### 建议二：实现前端认证流程和全局状态管理

**优先级：高**

当前前端没有任何登录/注册页面，也没有全局状态管理。三个页面各自独立持有 mock 数据副本，数据无法同步。

**建议：**
- 添加登录/注册页面，使用后端已实现的 auth API
- 引入 React Context 或 Zustand 管理全局状态（认证信息 + todos 数据）
- 添加路由守卫，未登录用户重定向到登录页
- 添加 axios 拦截器处理 401 错误

### 建议三：将 AI 功能接入真正的 LLM 服务

**优先级：中**

当前 AI 解析仅为硬编码的英文关键词匹配，无法处理中文输入，也无法实现 PRD 中描述的"自然语言解析时间和内容"功能。AI 分类和优先级建议接口完全缺失。

**建议：**
- 接入 LLM API（如 Claude API 或其他），实现真正的自然语言理解
- 至少完成 `/api/ai/parse`（解析时间、标题、分类、优先级）、`/api/ai/classify`、`/api/ai/suggest-priority` 三个接口
- 前端 Home 页面的自然语言输入框先调用 parse API 获取结构化信息，展示给用户确认后再创建任务

---

## 6. 评分

### 后端评分：6.5 / 10

| 维度 | 分数 | 说明 |
|------|------|------|
| 架构设计 | 8/10 | 项目结构清晰（config/database/models/middleware/handlers 分层合理），使用 Gin + GORM + SQLite 符合 PRD 技术栈要求 |
| 功能完整性 | 5/10 | 核心 CRUD 和认证基本完成，但缺少 logout、trend 统计、AI classify/suggest-priority 三个接口 |
| 代码质量 | 7/10 | 代码简洁规范，错误处理完善，但 generateID 非 UUID、Tags 类型错误、CompleteTodo 有无效代码 |
| 安全性 | 5/10 | JWT 认证中间件实现正确，但密钥硬编码、token 过期过长、无输入值域校验 |
| AI 功能 | 4/10 | 仅实现了基于英文关键词匹配的伪 AI 解析，不支持中文，缺失两个 AI 接口 |

### 前端评分：6.0 / 10

| 维度 | 分数 | 说明 |
|------|------|------|
| UI/UX 设计 | 8/10 | 界面美观，使用 Tailwind CSS 实现了良好的视觉效果，有动画过渡，响应式布局 |
| 功能完整性 | 5/10 | 任务列表、看板、统计三个页面骨架完成，但全部使用 mock 数据，缺少登录/注册/设置页 |
| 代码质量 | 6/10 | 组件结构合理，但数据类型与后端不一致（id/status/tags/category），无全局状态管理导致页面间数据不同步 |
| API 对接 | 3/10 | api.ts 中定义了所有 API 函数但无一被实际调用，全部页面使用 MOCK_TODOS |
| 可维护性 | 7/10 | TypeScript 类型定义、组件拆分、useMemo 优化等体现了良好的工程意识 |

### 综合评价

项目处于**原型/骨架阶段**。后端和前端各自的基础框架已搭好，核心 CRUD 后端逻辑基本可用，前端 UI 展示效果良好。但前后端尚未真正对接，存在多处数据类型/枚举值不一致问题，AI 功能仅为占位实现，认证流程前端缺失。距离 PRD 描述的完整产品仍有较大差距，预估需要补充约 40% 的工作量。
