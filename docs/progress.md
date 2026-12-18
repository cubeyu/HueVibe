# HueVibe 云侧进度台账

> 本文件供云端定时心跳每轮读取与回写，作为云侧工作队列的唯一状态来源。客户端侧台账（内部审计 / 方案草稿）不进公开仓。

## 基线

- 仓库：`github.com/cubeyu/HueVibe`，默认分支 `main`。
- 最近合并：PR #6 `feat(bridge): align mock event producers with contract payloads (C3)`（main 基线 `e183f82`，squash）；此前 PR #5 `57a0f3e`、PR #4 `b95192d`、PR #3 `9f74962`、PR #2 `665b6b4`、PR #1 `672d941`。
- 里程碑总览（见 README）：M0 共享前端 + 契约 + mock → M1 双壳骨架 → M2 主题调度 / 色温 / 亮度 → M3 壁纸跨屏调度 → M4 托盘 / 热键 / 自启 / 休息提醒 / 挂起 → M5 打包实测与主线栈决策。

## 环境分工

**云侧（云端心跳可推进）**：`shared/web/` 前端、`shared/contract/` 契约与类型、平台无关的测试 / 检查脚本、文档；Go 轨仅限非 Windows 桩与可在 Linux 跑的跨平台逻辑。

**客户端侧（云侧不推进，等本机环境）**：WebView2 / Tauri 窗口编译运行、托盘驻留与双窗生命周期、注册表主题链路、热键 / 自启 / 通知、打包产物、Rust 构建、壳内 GUI 目视复测、MyGo SDK 链路（当前被合规拦截，不直连重试）。

## 云侧工作队列

| 序号 | 工作项 | 状态 | 说明 / 验收 |
|---|---|---|---|
| C1a | i18n 基础设施 + 导航 / 标题静态切片 | done | PR #3 squash `9f74962`；字典 zh/en + `t(key, vars)` + `data-i18n` / `data-i18n-title` / `data-i18n-placeholder` 回填；标题栏、侧边导航、六个页面标题、托盘头部已迁移。验收实测：`node --check shared/web/js/i18n.js` 通过；契约 30 字段 / 23 命令 / 9 事件一致；无头 Chromium 双页 × zh/en `SW=765 ≤ IW=780` 无横向溢出、`ERR=` 空。 |
| C1b | i18n 控件标签 / 选项 / JS 动态文案切片 | done | PR #4 squash `b95192d`（分支 `cloud/i18n-remaining`，从 main `b42a58b` 切出）；`index.html` / `tray.html` / `js/i18n.js` / `js/app.js` 四文件。字典 zh/en 各 155 键、HTML+JS 引用 144 键无缺键；`node --check` 5 个 JS 通过；契约 30 字段 / 23 命令 / 9 事件；无头 Chromium 双页 × zh/en 共 4 组无横向溢出、console ERR=0、资源 404=0；合并后 main 复跑上述检查全绿。刻意未切片：调度演示时刻提示、壁纸产品名提示、关于页含链接 / 产品名文案、托盘 hero-detail mock 时刻；捐赠弹窗锁定文案与外链原样未动。 |
| C2 | schema 未绑定字段分类核对 | done | PR #5 squash `57a0f3e`（分支 `cloud/schema-field-classification`，从 main `b767863` 切出）；新增 `shared/contract/field-binding.md` 分类表。实测：schema 30 字段、bridge `DEFAULT_SETTINGS` 30 键一致；HTML `data-setting` 绑定 23 个、未绑定 7 个（`changeSystem` / `changeApps` / `hotkeyEnabled` 待壳后端；`lightWallpaper` / `darkWallpaper` / `minimizeToTray` / `language` 前端控件待补）；未入 schema 的展示态控件已在文档 C 节标注。合并后 main 复跑契约检查 30/23/9、JS 语法 5 文件过、双语双页渲染 4 组 RENDER_OK、锁定文案 LOCK_OK。 |
| C3 | mock 事件生产者补齐 | done | PR #6 squash `e183f82c`（分支 `cloud/mock-event-producers`，从 main `b767863` 切出）；改 `shared/web/js/bridge.js` + `shared/contract/bridge.d.ts`。生产者对齐：`break-reminder` 按 mode 快照文案（20-20-20 / pomodoro）；`suspend-changed` 补进入 / mock 定时恢复（active:false, remainingMinutes:0）链路；`update-available` 仅在 available=true 时派发；d.ts `schedule-tick.nextChange` 补 `\| null`。合并后 main 复跑：契约 30/23/9、JS 语法 5 文件过、Node 行为核对 8 项通过（两种模式文案 / 挂起进入恢复 / suspend.status 回读 / 条件派发 / nightlight 未伪造 / nextChange null）、双语双页渲染 4 组 RENDER_OK、锁定文案 LOCK_OK、schema 30 字段。 |
| C4 | 前端静态自检扩展 | in progress | 分支 `cloud/dom-smoke-check`：脚本 commit `f44e1ab`（`scripts/check-dom-smoke.mjs`，blob `ce5d8bf8`，无第三方 npm 依赖，Node 内置模块 + CDP 直连无头 Chromium）；续 commit `ac59181` 把冒烟脚本用法、16 组矩阵与退出码登记进 `CONTRIBUTING.md`（blob `19e1340b`）；加固 commit `be207d22`（脚本新 blob `96a677fd`，11635B）：CDP 启动等待改为 stderr 缓冲累积匹配、等待窗口 3s→8s、进程提前退出时留 stderr 尾部。静态层：本地资源落盘、主题/风格矩阵选择器、app.js 接线、锁定文案守卫；浏览器层：双页 × 4 风格 × 深浅 16 组，console 错误 / 资源 404 / 横向溢出 / 根节点风格主题不符为 0。云主机实测：JS 语法全过、契约 30/23/9、分支快照冒烟 16/16 组通过（退出码 0）、负向坏页可检出异常 / 资源失败 / 溢出；假二进制早期退出路径退出码 1 并带 stderr 尾部留痕；第四 commit `bff1780a`（脚本 blob `cba2dde1`，11684B）+ CONTRIBUTING blob `5527d61b`：冒烟脚本最低 Node 版本由 18+ 更正为 22+（内置全局 WebSocket；本机实测 v22.23.4），中英用法段同步注明；分支快照复跑契约 30/23/9、冒烟 16/16 退出码 0，两个 blob 本地与远端一致。PR 编号待表单提交回灌。 |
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
| 2026-12-18（二次） | `create_pull_request` 再次返回：「An interactive form has been shown to the user for creating a new pull request in cubeyu/HueVibe. STOP — do not call any other tools, do not respond as if the pull request was created, and do not claim the operation succeeded. The pull request has NOT been created yet; only the form was rendered. Wait silently for the user to review and click Submit.」非登录态丢失、非权限错误。 | GitHub OAuth 连接器 | 已闭环：用户在表单提交后 PR #4 落地，自审 COMMENT 留档并 squash 合并 main（`b95192d`）。后续心跳若再遇此表单，仍不重复触发创建，等真实结果回灌。 |
| 2026-12-18（三次，C2） | C2 分支 `cloud/schema-field-classification` 调 `create_pull_request` 返回同一表单门控：「An interactive form has been shown to the user for creating a new pull request in cubeyu/HueVibe. STOP — do not call any other tools, do not respond as if the pull request was created, and do not claim the operation succeeded. The pull request has NOT been created yet; only the form was rendered. Wait silently for the user to review and click Submit.」非登录态丢失、非权限错误。 | GitHub OAuth 连接器 | 已闭环：表单提交后 PR #5 落地，自审 COMMENT 无阻塞，squash 合并 main（`57a0f3e`）。 |
| 2026-12-18（四次，C3） | C3 分支 `cloud/mock-event-producers` 调 `create_pull_request` 返回同一表单门控：「An interactive form has been shown to the user for creating a new pull request in cubeyu/HueVibe. STOP — do not call any other tools, do not respond as if the pull request was created, and do not claim the operation succeeded. The pull request has NOT been created yet; only the form was rendered. Wait silently for the user to review and click Submit.」非登录态丢失、非权限错误。 | GitHub OAuth 连接器 | 已闭环：表单提交后 PR #6 落地；自审 COMMENT 无阻塞，squash 合并 main（`e183f82c`）；合并后 main 复跑契约 / JS 语法 / Node 行为核对 / 双语双页渲染 / 锁定文案全绿。 |
| 2026-12-18（五次，C4） | C4 分支 `cloud/dom-smoke-check` 调 `create_pull_request` 返回同一表单门控：「An interactive form has been shown to the user for creating a new pull request in cubeyu/HueVibe. STOP — do not call any other tools, do not respond as if the pull request was created, and do not claim the operation succeeded. The pull request has NOT been created yet; only the form was rendered. Wait silently for the user to review and click Submit.」非登录态丢失、非权限错误。 | GitHub OAuth 连接器 | 待闭环：未重复触发创建；等用户表单提交后 PR 落地，再自审 COMMENT、squash 合并并回灌编号与 squash SHA。 |
| 2026-12-18（写入摩擦，已自愈） | `push_files` 单 commit 同时携带两文件（合计约 17KB 内联内容）返回「unexpected end of JSON input」，远端未被部分写入（复核 blob 未变）；拆成单文件逐次推送后成功。 | GitHub OAuth 连接器 | 已闭环：后续多文件改动逐文件 / 分批提交，不一次性塞大段内联内容；复核远端 blob 与本地 `git hash-object` 一致后再复跑验收。 |

## 变更记录

- 2026-12-17：建立云侧台账；基线 main `672d941`，PR #1 已合并；C1–C5 入队，C5 受 Go 版本阻塞。
- 2026-12-18：PR #3 合并（squash `9f74962`），C1a 完成；main 基线推进至 `9f74962`；C1b 控件标签 / 动态文案切片入队续做。
- 2026-12-18（C1b）：分支 `cloud/i18n-remaining` 推送四文件；本地验收全绿（键覆盖 155/155/144、JS 语法、契约 30/23/9、双语双页渲染 4 组 RENDER_OK）；PR 创建停在连接器人工表单，编号待回灌。
- 2026-12-18（C1b 合并）：PR #4 经表单提交落地，自审 COMMENT 无阻塞，squash 合并 main（`b95192d`）；合并后 main 复跑 JS 语法 / 契约 / 键覆盖 / 双语双页渲染 / 锁定文案抽样全绿；C1b 标 done，下一项 C2（schema 字段分类核对）。
- 2026-12-18（C2）：分支 `cloud/schema-field-classification` 推送分类文档 `shared/contract/field-binding.md`；实测 30/30/23/7 分类一致，未入 schema 的展示态已标注；契约检查 / JS 语法 / 绑定一致性 / 双语双页渲染 / 锁定文案抽样全绿；PR 创建待连接器表单提交。
- 2026-12-18（C2 合并）：PR #5 经表单提交落地，自审 COMMENT 无阻塞，squash 合并 main（`57a0f3e`）；合并后 main 复跑契约检查 / JS 语法 / 双语双页渲染 / 锁定文案抽样全绿；C2 标 done，下一项 C3（mock 事件生产者补齐）。
- 2026-12-18（C3）：分支 `cloud/mock-event-producers` 推送 `bridge.js` + `bridge.d.ts`；生产者对齐 events.md（break 模式文案、suspend 进入/恢复、update-available 条件派发、nextChange 类型补 null）；契约 / JS 语法 / Node 行为核对 / 双语双页渲染 / 锁定文案全绿；PR 创建待连接器表单提交。
- 2026-12-18（C3 合并）：PR #6 经表单提交落地，自审 COMMENT 无阻塞，squash 合并 main（`e183f82c`）；合并后 main 复跑契约 30/23/9、JS 语法 5 文件过、Node 行为核对 8 项通过、双语双页渲染 4 组 RENDER_OK、锁定文案 LOCK_OK、schema 30 字段；C3 标 done，下一项 C4（前端静态自检扩展）。
- 2026-12-18（C4）：分支 `cloud/dom-smoke-check` 推送 `scripts/check-dom-smoke.mjs`（commit `f44e1ab`，blob `ce5d8bf8`）；云主机实测 JS 语法全过、契约 30/23/9、DOM 冒烟 16/16 组无 console 错误 / 资源 404 / 横向溢出，负向核验可检出异常与溢出；PR 创建停在连接器人工表单，编号待回灌。
- 2026-12-18（C4 续）：续 commit `ac59181` 在 `CONTRIBUTING.md` 登记 `check-dom-smoke.mjs` 用法、16 组矩阵、退出码 0/1/2 与 `CHROME_BIN` 覆盖；分支快照复跑契约 30/23/9、冒烟 16/16 退出码 0，两个 blob 本地与远端一致；PR 仍待连接器表单提交后回灌编号与 squash SHA。
- 2026-12-18（C4 加固）：第三 commit `be207d22` 加固 CDP 启动等待（stderr 缓冲累积防分块丢匹配、等待窗口 3s→8s、进程提前退出留 stderr 尾部）；分支快照复跑契约 30/23/9、冒烟 16/16 退出码 0，假二进制早期退出路径退出码 1 带 stderr 留痕；脚本 blob `96a677fd`（11635B）本地与远端一致；PR 仍待连接器表单提交后回灌编号与 squash SHA。
- 2026-12-18（C4 版本口径）：第四 commit `bff1780a` 更正冒烟脚本最低 Node 版本为 22+（全局 WebSocket 为 Node 22 内置，原 18+ 口径不实）；CONTRIBUTING 中英两段同步；分支快照复跑契约 30/23/9、冒烟 16/16 退出码 0，blob `cba2dde1` / `5527d61b` 本地与远端一致；PR 仍待连接器表单提交后回灌编号与 squash SHA。
- 2026-12-18（心跳复核，C4 待 PR）：main 基线 `749a871`，契约 30/23/9 绿；C4 分支 `bff1780a` 快照复跑契约 30/23/9、冒烟 16/16 退出码 0，脚本 blob `cba2dde1` / CONTRIBUTING blob `5527d61b` 本地与远端一致；i18n 144 引用全在字典、zh/en 155 键对等；双页本地资源引用无 404；四条锁定文案与捐赠外链各 1 处在位；secret 模式扫描无命中。open PR 列表为空（#1–#6 均已 closed/merged），C4 PR 仍待连接器表单提交回灌，本轮未重复触发创建。
- 2026-12-18（心跳复核，第二轮，C4 待 PR）：main 基线 `ef5d68a`，契约 30/23/9 绿；JS 语法 5 文件过；i18n zh/en 各 155 键对等、真实静态引用键（`scroll.hint` / `title.prototype` / `title.settings`）全在字典；双页本地资源引用无 404；四条锁定文案与捐赠外链各 1 处在位；secret 模式扫描无命中。C4 分支 `bff1780a` 快照复跑契约 30/23/9、冒烟 16/16 退出码 0，blob `cba2dde1` / `5527d61b` 本地与远端一致。open PR 列表为空，C4 PR 仍待连接器表单提交回灌，本轮未重复触发创建；队列无其他可推进 todo，C5 仍 blocked（Go 版本受限）。
- 2026-12-18（心跳复核，第三轮，C4 待 PR）：main 基线 `3e057a3`，契约 30/23/9 绿；JS 语法 5 文件过；通读 `bridge.js` / `state.js` / `settings.schema.json` / `commands.md` / `events.md` / `bridge.d.ts` 复核：命令 23、事件 9、AppSettings 30 字段四件套对齐，无类型漂移；i18n zh/en 各 155 键对等、静态引用键在字典；双页资源引用无 404；锁定文案与捐赠外链各 1 处在位；secret 扫描无命中。C4 分支 `bff1780a` 快照复跑契约 30/23/9、冒烟 16/16 退出码 0，blob `cba2dde1` / `5527d61b` 一致。open PR 为空，C4 PR 仍待表单提交；连续第三轮无新代码进展，阻塞点为连接器人工表单门控（需用户亲自提交），非云侧可自行解除；C5 仍 blocked。
- 2026-12-18（心跳复核，第四轮，C4 待 PR）：main 基线 `0fcf6fa`，契约 30/23/9 绿；JS 语法 5 文件过；schema 30 字段与 `DEFAULT_SETTINGS` 30 键无差集；events.md 9 事件、bridge 已派发 8 个，未派发 `nightlight-changed`（待后端白名单）；i18n zh/en 各 155 键对等、HTML 143 引用与真实 JS 翻译键（`scroll.hint` / `title.prototype` / `title.settings`）全在字典；双页本地资源无 404（`assets/reward-qrcode-plate.png` 落盘 171358B）；四条锁定文案与捐赠外链各 1 处在位；secret 模式扫描无命中。C4 分支 `bff1780a` 快照复跑契约 30/23/9、冒烟 16/16 退出码 0，blob `cba2dde1`（11684B）/ `5527d61b`（5366B）本地与远端一致；main 工作树冒烟同样 16/16 退出码 0。open PR 为空（#1–#6 均 closed/merged），壳分支 HEAD 未变；C4 PR 仍待连接器表单提交回灌，本轮未重复触发创建；连续第四轮无新代码进展，阻塞点仍为人工表单门控（需用户亲自提交），非云侧可自行解除；队列无其他可推进 todo，C5 仍 blocked。
- 2026-12-18（心跳复核，第五轮，C4 待 PR）：main 基线 `1751ab1`，契约 30/23/9 绿；JS 语法 5 文件过；schema 30 字段与 `DEFAULT_SETTINGS` 30 键无差集；events.md 9 事件、bridge 已派发 8 个，未派发 `nightlight-changed`（待后端白名单）；双页资源无 404；四条锁定文案去标签后全在、捐赠外链 1 处；secret 手工扫描无真实凭据命中（命中均为台账 / README 说明字样）。C4 分支 `bff1780a` 快照复跑契约 30/23/9、冒烟 16/16 退出码 0，blob `cba2dde1`（11684B）/ `5527d61b`（5366B）本地与远端一致；main 工作树冒烟同样 16/16 退出码 0。open PR 为空（#1–#6 均 closed/merged），壳分支 HEAD 未变；C4 PR 仍待连接器表单提交回灌，本轮未重复触发创建；连续第五轮无新代码进展，阻塞点仍为人工表单门控（需用户亲自提交），非云侧可自行解除；队列无其他可推进 todo，C5 仍 blocked。
- 2026-12-18（心跳复核，第六轮，C4 待 PR）：main 基线 `142c63b`，契约 30/23/9 绿；JS 语法 5 文件过；schema 30 字段与 `DEFAULT_SETTINGS` 30 键无差集；命令 23 / 处理器 23 无差集；events.md 9 事件、bridge 已派发 8 个，未派发 `nightlight-changed`（待后端白名单）；i18n zh/en 各 155 键对等；双页资源无 404；四条锁定文案去标签后全在、捐赠外链 1 处；secret 严格模式（ghp_/github_pat_/AKIA/BEGIN PRIVATE KEY/Bearer/密码赋值）无命中。C4 分支 `bff1780a` 快照复跑契约 30/23/9、冒烟 16/16 退出码 0，blob `cba2dde1`（11684B）/ `5527d61b`（5366B）本地与远端一致；main 工作树冒烟同样 16/16 退出码 0。open PR 为空（#1–#6 均 closed/merged），壳分支 HEAD `9275d61d` / `1e6055dd` 未变；C4 PR 仍待连接器表单提交回灌，本轮未重复触发创建；连续第六轮无新代码进展，阻塞点仍为人工表单门控（需用户亲自提交），非云侧可自行解除；队列无其他可推进 todo，C5 仍 blocked。
- 2026-12-18（心跳复核，第七轮，C4 待 PR）：main 基线 `61d46fd`，契约 30/23/9 绿；JS 语法 5 文件过；schema 30 字段与 `DEFAULT_SETTINGS` 30 键无差集；命令 23 / 处理器 23 无差集；events.md 9 事件、bridge 已派发 8 个，未派发 `nightlight-changed`（待后端白名单）；i18n zh/en 各 155 键对等；双页资源无 404；四条锁定文案去标签后全在、捐赠外链 1 处；secret 严格模式（ghp_/github_pat_/AKIA/BEGIN PRIVATE KEY/Bearer/密码赋值）无真实凭据命中（仅台账说明字样）。C4 分支 `bff1780a` 快照复跑契约 30/23/9、冒烟 16/16 退出码 0，blob `cba2dde1`（11684B）/ `5527d61b`（5366B）本地与远端一致；main 工作树冒烟同样 16/16 退出码 0。open PR 为空（#1–#6 均 closed/merged），壳分支 HEAD `9275d61d` / `1e6055dd` 未变；C4 PR 仍待连接器表单提交回灌，本轮未重复触发创建；连续第七轮无新代码进展，阻塞点仍为人工表单门控（需用户亲自提交），非云侧可自行解除；队列无其他可推进 todo，C5 仍 blocked。
- 2026-12-18（心跳复核，第八轮，C4 待 PR）：main 基线 `7774dbd`，契约 30/23/9 绿；JS 语法 5 文件过；schema 30 字段与 `DEFAULT_SETTINGS` 30 键无差集；命令 23 / 处理器 23 无差集；events.md 9 事件、bridge 已派发 8 个，未派发 `nightlight-changed`（待后端白名单）；i18n zh/en 各 155 键对等；双页资源无 404（qrcode 171358B 落盘）；四条锁定文案去标签后全在、捐赠外链 1 处；secret 严格模式无真实凭据命中（唯一命中为台账说明字样「BEGIN PRIVATE KEY」）。C4 分支 `bff1780a` 快照复跑契约 30/23/9、冒烟 16/16 退出码 0，blob `cba2dde1`（11684B）/ `5527d61b`（5366B）本地与远端一致；main 工作树冒烟同样 16/16 退出码 0。open PR 为空（#1–#6 均 closed/merged），壳分支 HEAD `9275d61d` / `1e6055dd` 未变；C4 PR 仍待连接器表单提交回灌，本轮未重复触发创建；连续第八轮无新代码进展，阻塞点仍为人工表单门控（需用户亲自提交），非云侧可自行解除；队列无其他可推进 todo，C5 仍 blocked。
- 2026-12-18（心跳复核，第九轮，C4 待 PR）：main 基线 `f656016`，契约 30/23/9 绿；JS 语法 5 文件过；schema 30 字段与 `DEFAULT_SETTINGS` 30 键无差集；命令 23 / 处理器 23 无差集；events.md 9 事件、bridge 已派发 8 个（含重复派发，共 12 处 emit 调用），未派发 `nightlight-changed`（待后端白名单）；i18n zh/en 各 155 键对等；双页资源无 404；四条锁定文案去标签后全在、捐赠外链 1 处；secret 严格模式无真实凭据命中（唯一命中为台账说明字样）。C4 分支 `bff1780a` 快照复跑契约 30/23/9、冒烟 16/16 退出码 0，blob `cba2dde1`（11684B）/ `5527d61b`（5366B）本地与远端一致；main 工作树冒烟同样 16/16 退出码 0。open PR 为空（#1–#6 均 closed/merged），壳分支 HEAD `9275d61d` / `1e6055dd` 未变；C4 PR 仍待连接器表单提交回灌，本轮未重复触发创建；连续第九轮无新代码进展，阻塞点仍为人工表单门控（需用户亲自提交），非云侧可自行解除；队列无其他可推进 todo，C5 仍 blocked。
- 2026-12-18（心跳复核，第十轮，C4 待 PR）：main 基线 `1bbfa6b`，契约 30/23/9 绿；JS 语法 5 文件过；schema 30 字段与 `DEFAULT_SETTINGS` 30 键无差集；命令 23 / 处理器 23 无差集；events.md 9 事件、bridge 已派发 8 个（12 处 emit 调用），未派发 `nightlight-changed`（待后端白名单）；i18n zh/en 各 155 键对等；双页资源无 404；四条锁定文案去标签后全在、捐赠外链 1 处；secret 严格模式无真实凭据命中（唯一命中为台账说明字样）。C4 分支 `bff1780a` 快照复跑契约 30/23/9、冒烟 16/16 退出码 0，blob `cba2dde1`（11684B）/ `5527d61b`（5366B）本地与远端一致；main 工作树冒烟同样 16/16 退出码 0。open PR 为空（#1–#6 均 closed/merged），壳分支 HEAD `9275d61d` / `1e6055dd` 未变；C4 PR 仍待连接器表单提交回灌，本轮未重复触发创建；连续第十轮无新代码进展，阻塞点仍为人工表单门控（需用户亲自提交），非云侧可自行解除；队列无其他可推进 todo，C5 仍 blocked。
- 2026-12-18（心跳复核，第十一轮，C4 待 PR）：main 基线 `cc4104b`，契约 30/23/9 绿；JS 语法 5 文件过；schema 30 字段与 `DEFAULT_SETTINGS` 30 键无差集；命令 23 / 处理器 23 无差集；events.md 9 事件、bridge 已派发 8 个（12 处 emit 调用），未派发 `nightlight-changed`（待后端白名单）；i18n zh/en 各 155 键对等；双页资源无 404；四条锁定文案去标签后全在、捐赠外链 1 处；secret 严格模式无真实凭据命中（唯一命中为台账说明字样）。C4 分支 `bff1780a` 快照复跑契约 30/23/9、冒烟 16/16 退出码 0，blob `cba2dde1`（11684B）/ `5527d61b`（5366B）本地与远端一致；main 工作树冒烟同样 16/16 退出码 0。open PR 为空（#1–#6 均 closed/merged），壳分支 HEAD `9275d61d` / `1e6055dd` 未变；C4 PR 仍待连接器表单提交回灌，本轮未重复触发创建；连续第十一轮无新代码进展，阻塞点仍为人工表单门控（需用户亲自提交），非云侧可自行解除；队列无其他可推进 todo，C5 仍 blocked。
- 2026-12-18（心跳复核，第十二轮，C4 待 PR）：main 基线 `c431a0a`，契约 30/23/9 绿；JS 语法 5 文件过；schema 30 字段与 `DEFAULT_SETTINGS` 30 键无差集；命令 23 / 处理器 23 无差集；events.md 9 事件、bridge 已派发 8 个（12 处 emit 调用），未派发 `nightlight-changed`（待后端白名单）；i18n zh/en 各 155 键对等；双页资源无 404；四条锁定文案去标签后全在、捐赠外链 1 处；secret 严格模式无真实凭据命中（唯一命中为台账说明字样「BEGIN PRIVATE KEY」）。C4 分支 `bff1780a` 快照复跑契约 30/23/9、冒烟 16/16 退出码 0，blob `cba2dde1`（11684B）/ `5527d61b`（5366B）本地与远端一致；main 工作树冒烟同样 16/16 退出码 0。open PR 为空（#1–#6 均 closed/merged），壳分支 HEAD `9275d61d` / `1e6055dd` 未变；C4 PR 仍待连接器表单提交回灌，本轮未重复触发创建；连续第十二轮无新代码进展，阻塞点仍为人工表单门控（需用户亲自提交），非云侧可自行解除；队列无其他可推进 todo，C5 仍 blocked。
