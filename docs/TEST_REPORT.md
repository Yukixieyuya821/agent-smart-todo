# 智能待办助手 — 测试报告

**审查日期：** 2026-02-28
**审查范围：** 后端（FastAPI）、前端（React + Tailwind）

---

## 1. 功能覆盖检查

### 后端

| PRD 功能 | 实现状态 | 说明 |
|----------|----------|------|
| 用户注册/登录 | ✅ 已实现 | `POST /api/auth/register` `POST /api/auth/login` |
| 任务 CRUD | ✅ 已实现 | GET/POST/PUT/DELETE `/api/todos` |
| 切换完成状态 | ✅ 已实现 | `PATCH /api/todos/{id}/complete` |
| 自然语言解析 | ✅ 已实现（Mock） | `POST /api/ai/parse`，基于关键词规则 |
| 自动分类 | ✅ 已实现 | `POST /api/ai/classify` |
| 优先级建议 | ✅ 已实现 | `POST /api/ai/suggest-priority` |
| 统计汇总 | ✅ 已实现 | `GET /api/stats/summary` |
| 完成趋势 | ✅ 已实现 | `GET /api/stats/trend` |
| 用户登出 | ❌ 未实现 | PRD 有 `POST /api/auth/logout`，代码中缺失 |
| 智能提醒推送 | ❌ 未实现 | PRD 功能5，属于进阶功能，需额外任务队列 |

### 前端

| PRD 页面 | 实现状态 | 说明 |
|----------|----------|------|
| 任务列表页 `/` | ✅ 已实现 | AI 输入框 + 分类筛选 + 任务列表 |
| 看板页 `/kanban` | ✅ 已实现 | 三列看板，支持按钮移动状态 |
| 统计页 `/stats` | ✅ 已实现 | 概览卡片 + 饼图 + 柱状图 |
| 登录/注册页 `/auth` | ❌ 未实现 | PRD 有规划，代码中缺失 |
| 设置页 `/settings` | ❌ 未实现 | PRD 有规划，属于次要功能 |

---

## 2. 代码质量问题

### 后端

| 严重度 | 文件 | 行 | 问题 |
|--------|------|----|------|
| 🔴 高 | `routers/auth.py` | 14 | `SECRET_KEY = "change-this-secret-in-production"` — 硬编码密钥，生产环境需改为环境变量 |
| 🔴 高 | `routers/auth.py` / `routers/deps.py` | — | `SECRET_KEY` 在两处分别定义，不一致时会导致 token 验证失败，应提取到统一配置模块 |
| 🟡 中 | `routers/todos.py` | 34 | `Todo(... **data.model_dump())` — 若 `tags` 字段为 `None` 会覆盖数据库默认值，建议过滤 None |
| 🟡 中 | `models.py` | 9 | `gen_uuid()` 作为 `default=` 传入 Column，SQLAlchemy 会在每次定义时只调用一次，应使用 `default=gen_uuid`（不加括号）— 当前代码已正确 ✅ |
| 🟡 中 | `routers/stats.py` | 16 | `range` 是 Python 内置函数名，作为参数名遮蔽了内置，建议改为 `time_range` |
| 🟢 低 | `routers/ai.py` | 20-33 | `parse_due_date` 用 `datetime.utcnow()` 而非时区感知时间，结果与用户本地时间可能有偏差 |

### 前端

| 严重度 | 文件 | 行 | 问题 |
|--------|------|----|------|
| 🟡 中 | `pages/Kanban.tsx` | 全文 | 看板仅支持按钮移动状态，标题声称"支持拖拽"但拖拽逻辑中 `onDrop` 调用了 `moveToColumn`，实际可用 — ✅ 逻辑正确 |
| 🟡 中 | `api.ts` | 全文 | `MOCK_TODOS` 与真实 API 调用混用，没有统一的数据层抽象，连接后端时需要大量改动 |
| 🟡 中 | `pages/Home.tsx` | 26-28 | `handleAiParse` 完全复制了后端 `ai.py` 的关键词逻辑，与后端 API 脱钩，应调用 `/api/ai/parse` |
| 🟢 低 | `App.tsx` | — | 未做路由鉴权，`/`、`/kanban`、`/stats` 无需登录即可访问 |

---

## 3. 前后端接口一致性

| 项目 | 结论 |
|------|------|
| Todo 创建接口 | ✅ `POST /api/todos` 请求体与 `TodoCreate` schema 一致 |
| Todo 完成切换 | ✅ `PATCH /api/todos/{id}/complete` 路径匹配 |
| AI 解析接口 | ⚠️ 前端未实际调用 `/api/ai/parse`，使用本地 mock 逻辑代替 |
| 统计接口 | ⚠️ 前端统计页使用 `MOCK_TODOS` 本地计算，未调用 `/api/stats/summary` |
| 认证 token | ✅ `api.ts` 中 axios 拦截器正确注入 `Bearer token` |

---

## 4. 改进建议（优先级排序）

1. **将 `SECRET_KEY` 提取到环境变量**
   在 `backend/` 根目录创建 `.env` 文件，使用 `python-dotenv` 或 `pydantic-settings` 读取，避免密钥硬编码。

2. **前端实现真实 API 调用**
   将 `Home.tsx` 的 AI 解析、`Stats.tsx` 的统计数据改为调用后端接口，并实现登录页 `/auth` 完成完整认证流程。

3. **统一后端 `SECRET_KEY` 配置**
   提取 `auth.py` 和 `deps.py` 中重复的常量到 `config.py`，消除不一致风险。

---

## 5. 整体评分

| 模块 | 评分 | 说明 |
|------|------|------|
| **后端** | **7.5 / 10** | 接口覆盖完整，数据模型清晰，鉴权机制正确；主要扣分点：SECRET_KEY 硬编码、两处重复定义、缺少 logout 接口 |
| **前端** | **7.0 / 10** | 三个核心页面均已实现，UI 风格统一；主要扣分点：未接入真实 API、缺少登录页、数据层未抽象 |

**综合结论：** 项目骨架完整，可正常运行演示。进入生产前需完成认证安全加固、前端 API 对接和登录流程。
