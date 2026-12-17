# HueVibe 云侧进度台账

> 本文件供云端定时心跳每轮读取与回写，作为云侧工作队列的唯一状态来源。客户端侧台账（内部审计 / 方案草稿）不进公开仓。

## 基线

- 仓库：`github.com/cubeyu/HueVibe`，默认分支 `main`。
- 最近合并：PR #3 `feat(i18n): dictionary-based static text binding foundation (C1a)`（main 基线 `9f74962`，squash）；此前 PR #2 `665b6b4`、PR #1 `672d941`。
- 里程碑总览（见 README）：M0 共享前端 + 契约 + mock → M1 双壳骨架 → M2 主题调度 / 色温 / 亮度 → M3 壁纸跨屏调度 → M4 托盘 / 热键 / 自启 / 休息提醒 / 挂起 → M5 打包实测与主线栈决策。

## 环境分工

**云侧（云端心跳可推进）**：`shared/web/` 前端、`shared/contract/` 契约与类型、平台无关的测试 / 检查脚本、文档；Go 轨仅限非 Windows 桩与可在 Linux 跑的跨平台逻辑。

**客户端侧（云侧不推进，等本机环境）**：WebView2 / Tauri 窗口编译运行、托盘驻留与双窗生命周期、注册表主题链路、热键 / 自启 / 通知、打包产物、Rust 构建、壳内 GUI 目视复测、MyGo SDK 链路（当前被合规拦截，不直连重试）。

## 云侧工作队列

| 序号 | 工作项 | 状态 | 说明 / 验收 |
|---|---|---|---|
| C1a | i18n 基础设施 + 导航 / 标题静态切片 | done | PR #3 squash `9f74962`；字典 zh/en + `t(key, vars)` + `data-i18n` / `data-i18n-title` / `data-i18n-placeholder` 回填；标题栏、侧边导航、六个页面标题、托盘头部已迁移。验收实测：`node --check shared/web/js/i18n.js` 通过；契约 30 字段 / 23 命令 / 9 事件一致；无头 Chromium 双页 × zh/en `SW=765 ≤ IW=780` 无横向溢出、`ERR=` 空。 |
| C1b | i18n 控件标签 / 选项 / JS 动态文案切片 | todo | 卡片 / 行 / 分段 / 选项标签、缩略图 mock 文案、JS 动态文案（hero 标题与副标题、托盘 `quickPill`、滚动提示 `snapHintText`、`app.js` 提示语、托盘分段与动作按钮）仍保留中文，待下一段切片补齐；未迁移文案暂留中文。 |
| C2 | schema 未绑定字段分类核对 | todo | 逐一核对 schema 30 字段：哪些应在前端绑定控件、哪些为纯展示态、哪些待壳后端；补契约说明或补绑定，未入 schema 的展示态在台账标注。 |
| C3 | mock 事件生产者补齐 | todo | 对照 `events.md`，在 bridge mock 内补齐可本地演示的事件派发链路；`nightlight-changed` 待后端调度链路，保持白名单，不伪造系统夜灯状态。 |
| C4 | 前端静态自检扩展 | todo | 在 `scripts/check-contract.mjs` 之外补 DOM 冒烟能力：双页 × 4 风格 × 深浅渲染，console 错误 / 资源 404 / 横向溢出为 0；无第三方依赖优先。 |
| C5 | Go 轨非 Windows 桩与跨平台测试 | blocked | 云主机 Go 1.23，`go.mod` 要求 go 1.27，版本偏低；仅可整理非 Windows 抽象桩与可跨平台单测，Windows 专属链路不在云侧编译。版本受限项标注「未核实」，不编造构建结果。 |

## 客户端侧阻塞清单（云侧只记录，不排期）

- Go 轨面板失焦隐藏待补窗口焦点跟踪；第二条 WebView 与单消息循环并发稳定性待长时实测。
- MyGo SDK 被合规拦截，纯 Go WebView2 为占位适配器。
- 壳内 GUI 渲染目视复测留待可前置本机环境。

## 验收与合并规则

1. 分支从 `main` 切出，命名 `cloud/<scope>`；每个 PR 只含一个自包含模块改动，可独立回滚。
2. 合并前必须真跑：`node --check` 相关 JS、`node scripts/check-contract.mjs`、无头 Chromium 双页渲染；验收证据留档，未验过的结论写「待验」，不写绿。
3. 写远端走 GitHub OAuth 连接器；本地 git 无有效推送凭据，不手搓 HTTP 协议绕过。
4. 红线：捐赠外链 `https://donate.techisle.top/` 与四条既定文案原样不动；mock 不伪造系统主题 / 色温 / 亮度 / 壁纸 / 提醒结果；跟踪文件不含 token / secret / 私钥；不做启动器 / 插件市场 / 第三方分发。

## 卡点登记

| 日期 | 现象 / 报错原文 | 归属 | 处置 |
|---|---|---|---|
| 2026-12-18 | 连接器 `create_pull_request` 弹出人工确认表单，工具返回「PR 尚未创建，停在表单等待提交」；非登录态丢失、非权限错误。 | GitHub OAuth 连接器 | 表单由用户点提交后 PR #3 才创建；后续心跳若再遇此表单，不重复触发创建，等真实结果回灌。 |

## 变更记录

- 2026-12-17：建立云侧台账；基线 main `672d941`，PR #1 已合并；C1–C5 入队，C5 受 Go 版本阻塞。
- 2026-12-18：PR #3 合并（squash `9f74962`），C1a 完成；main 基线推进至 `9f74962`；C1b 控件标签 / 动态文案切片入队续做。
