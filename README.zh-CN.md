# 随光 HueVibe

[English](./README.md)

> **随光 · HueVibe** — 一款跟随昼夜自动调整屏幕的轻量 Windows 小工具：按日出日落调度系统主题、护眼色温与亮度，辅以休息提醒；托盘常驻、被动跟随，不打扰、不抢戏。

> **当前版本**：`0.1.0-pre` —— pre-release 原型，尚未发布 git tag；里程碑状态见下文「里程碑状态」。

## 为什么做随光

同类护眼工具要么功能堆砌、安装包笨重且附带捆绑，要么只调色温、不管屏幕其余体验。随光走相反路线：

- **被动跟随昼夜** — 主题、色温、亮度按昼夜曲线自动调整；偶尔查看即可，不打断工作。
- **轻量优先** — 单后台进程，无多余常驻子进程；目标安装包 < 10 MB、空闲内存 < 30 MB。
- **护眼优先** — 夜间暖色档位、20-20-20 / 番茄钟休息提醒（只提醒、不锁屏），色敏感工作可临时挂起调度。
- **托盘优先** — 托盘速切浅色 / 深色 / 自动 / 护眼；主窗口按需打开。

## 画廊

原型内置四套视觉语言，深浅各一：

| 风格 | 深色 | 浅色 |
|---|---|---|
| Fluent 亚克力 | ![Fluent 深色](./docs/screenshots/style-fluent-dark.png) | ![Fluent 浅色](./docs/screenshots/style-fluent-light.png) |
| Tactile 轻拟物 | ![Tactile 深色](./docs/screenshots/style-tactile-dark.png) | ![Tactile 浅色](./docs/screenshots/style-tactile-light.png) |
| Liquid Glass 液态玻璃 | ![液态玻璃 深色](./docs/screenshots/liquid-dark.png) | ![液态玻璃 浅色](./docs/screenshots/liquid-light.png) |
| Pixel 像素方块 | ![Pixel 深色](./docs/screenshots/style-mc-dark.png) | ![Pixel 浅色](./docs/screenshots/style-mc-light.png) |

*两个独立窗口：设置主窗 + 托盘速调面板；此处并排构图仅为设计评审用，不作为壳加载页面。原型状态，后端未接入。*

## 产品目标（原型界面；后端链路未接入）

- **主题深浅调度** — 跟随系统 / 浅色 / 深色 / 自动，按固定时段或日出日落。
- **护眼色温** — 夜间暖 / 阅读柔 / 办公自然档位；与调度联动。
- **亮度跟随** — 白天 / 夜间亮度目标；台式显示器无可控显示路径时降级处理。
- **定时休息提醒** — 20-20-20 / 番茄钟（默认 45 分钟）：托盘通知 + 远眺提示；只提醒，不锁屏。
- **暂停挂起** — 色敏感工作临时退出调度，到时自动恢复。
- **托盘速切** — 浅色 / 深色 / 自动 / 护眼；全局热键唤起。
- **开机自启** 与**全局热键**。

## 界面风格

原型内置四套可切换视觉语言：

- **Fluent 亚克力** — 半透明磨砂，柔和平光。
- **Tactile 轻拟物** — 轻微质感起伏。
- **Liquid Glass 液态玻璃** — 通透折射、边缘高光、分层 sheen。
- **Pixel 像素方块** — 直角、等宽字体、绿色强调色。

## 竞品对比

仅定性对比；不为随光宣称实测包体 / 内存数字。下表 <10 MB / <30 MB 为设计**目标**，非实测值。

| 维度 | 随光 HueVibe | f.lux | 国产护眼宝类 |
|---|---|---|---|
| 平台 | Windows（目标平台，其他平台暂不规划） | 跨平台 | 以 Windows 为主 |
| 主题深浅调度 | 支持——按日出日落或固定时段 | 以色温为主，不切换系统主题 | 多为部分支持 |
| 护眼色温 | 支持——预设档位，与调度联动 | 支持，核心功能 | 常见 |
| 亮度跟随 | 支持——白天 / 夜间目标；台式显示器无可控路径时降级 | 有限 | 不一 |
| 休息提醒 | 支持——20-20-20 / 番茄钟，只提醒不锁屏 | 无内置休息提醒 | 常见 |
| 轻量承诺 | 目标：安装包 <10 MB、空闲内存 <30 MB（目标，非实测） | — | 安装包普遍偏重 |
| 隐私与捆绑 | 无广告、无捆绑、不收集不必要数据 | 商业软件，闭源 | 不一，部分带捆绑 / 广告 |
| 开源 | MIT 协议，源码可见 | 闭源 | 多为闭源 |

## 预览原型

仓库当前为高保真前端原型（原生 HTML/CSS/JS，无框架），位于 `shared/web/`：

- **在线预览**：https://aka.doubaocdn.com/s/xlDutq1rT0 —— v16 液态玻璃基线的托管 HTML 原型；后端未接入，演示数据仅作示意。
### 窗口模型（两个独立窗口）

成品为两个独立窗口，各自有独立尺寸、位置与生命周期，互不内嵌：

- **主窗** —— `shared/web/index.html`：设置、调度、护眼、壁纸、通用、关于。仅从托盘面板「打开主窗口」、桌面快捷方式或全局热键唤起。
- **托盘速调面板** —— `shared/web/tray.html`：点托盘图标或热键弹出，含浅 / 深 / 自动速切、护眼快捷操作，以及「打开主窗口」「退出」；失焦或再点托盘关闭。

程序启动后后台驻留托盘，默认不开主窗、不弹面板。托盘卡 markup 只维护在 `tray.html`，`index.html` 不再拷贝一份；并排截图仅为设计评审构图，不进任何壳加载页。

- 浏览器打开 `shared/web/index.html` 预览主窗；`shared/web/tray.html` 为托盘速调面板独立预览。
- 语言跟随系统；可加 `?lang=zh` / `?lang=en` 覆盖。中文显示**随光**，英文显示 **HueVibe**。
- `LightSwitch-Tauri原型.html` 为遗留单文件参考，不再作为新源。

## 运行桌面壳（原型，分支专有）

壳源码**不在** `main` 检出目录内，位于独立分支 `app/mygo-shell` 与 `app/tauri-shell`，共用 `shared/web/`，不复制前端资源。以下命令仅限 Windows，需切到对应分支后运行；壳侧完成度在云端 Linux 主机上未核实。

- **Go 轨（`app/mygo/`，分支 `app/mygo-shell`）** — 目标为 Windows 可运行。壳分支上已接通的真实系统链路：系统主题深浅切换
  （注册表 `AppsUseLightTheme` / `SystemUsesLightTheme`）与设置落盘到
  `%APPDATA%\HueVibe\config.json`；双窗生命周期（启动驻留托盘、面板切换、唤起主窗、关闭回托盘）
  在 Go WebView2 适配器内实现。其余能力保持 mock 占位。
  - 前置：Go 1.27+、WebView2 运行时。
  - 开窗：`cd app/mygo; go run .`
  - 命令行：`go run . --apply light|dark`、`go run . --toggle`。
  - 原型基线（包体 / 内存 / 启动耗时）见 `app/mygo/README.md`。
- **Tauri v2 轨（`app/tauri/`，分支 `app/tauri-shell`）** — 在 MSVC Rust 工具链上镜像同一套双窗生命周期、设置落盘与
  注册表主题切换；其余命令仍为占位，待后续里程碑接入。

基线数字为原型（mock 态）实测，非发布版指标。

## 服务契约

`shared/contract/` 为两条桌面栈共用的框架中立契约：

| 文件 | 内容 |
|---|---|
| `settings.schema.json` | 30 项配置模型，兼容旧配置 |
| `commands.md` | 可调用命令及载荷 / 返回类型 |
| `events.md` | 向前端派发的事件 |
| `bridge.d.ts` | `LSBridge.invoke / on / off` TypeScript 类型声明 |

## 双栈路线

两条桌面栈并行原型，共用同一份前端与同一份服务契约：

- **Tauri v2（Rust）** — 主线候选。
- **Go + MyGo** — 并行实验轨（MyGo 1.0 beta）。

M5 按包体、内存占用、启动速度、稳定性实测对比后再定主线；不提前单栈收敛。

### 轻量指标目标

- 安装包 **< 10 MB**
- 空闲内存 **< 30 MB**
- 空闲 CPU **0%**
- 单后台进程，无多余常驻子进程
- 冷启动秒开

## 路线图

- **M0** — 共享前端层、契约、浏览器侧 bridge mock。**已并入 `main`。**
- **M1** — Tauri 与 MyGo 壳骨架，加载同一份前端。**分支专有，未并入 `main`。**
- **M2** — 核心服务：主题调度、色温、亮度。**后端未接入。**
- **M3** — 多显示器壁纸调度。**仅 mock 占位。**
- **M4** — 系统集成：托盘、热键、自启、休息提醒、挂起。**壳分支 / 云端 mock。**
- **M5** — 打包实测对比，定主线栈。**未开始。**

## 里程碑状态

| 里程碑 | 状态 | 说明 |
|---|---|---|
| M0 — 共享前端、契约、浏览器侧 bridge mock | **已完成，在 `main`**（PR #1–#6） | 双窗原型、4 风格×深浅、中英双语 155 键、30 字段 schema、23 命令、9 事件、23 个内存 mock 处理器。 |
| M1 — Tauri / MyGo 壳骨架 | **分支专有，未并入 `main`** | 源码在分支 `app/mygo-shell`（Go WebView2）与 `app/tauri-shell`（Tauri v2）；云端 Linux 主机不可编译运行，壳侧完成度此处未核实。 |
| M2 — 主题调度、色温、亮度 | **后端未接入** | 前端仅有配置项、预设档位与 mock 处理器；本仓无日出日落计算、昼夜曲线插值，也无真实系统主题 / 色温 / 亮度链路。 |
| M3 — 多显示器壁纸调度 | **仅 mock 占位** | 壁纸命令返回占位值。 |
| M4 — 托盘、热键、自启、休息提醒、挂起 | **壳分支 / 云端 mock** | 真实托盘驻留、热键、自启、通知属壳侧工作；云端 bridge 仅有提醒与挂起恢复两个 mock 定时器。 |
| M5 — 打包实测、主线栈决策 | **未开始** | 无安装包，无实测包体 / 内存 / 启动数据。 |

昼夜调度引擎（日出日落计算、曲线插值、色温 / 亮度跟随）尚属设计目标，尚未落地。当前为高保真前端原型；调度、色温、亮度、壁纸、提醒、自启、热键、更新等后端路径**均未接入**；演示数据仅作示意，不代表真实系统行为。

## 边界与隐私

- 无广告、无捆绑、不收集不必要数据。
- **不做**第三方程序启动器、文件搜索、插件市场 / 在线插件分发。
- 核心界面不堆砌与屏幕调度、护眼无关的功能。

## 目录结构

```
.
├── shared/web/                  # 共享前端（原型新源）
│   ├── index.html                # 主窗：设置 / 调度 / 护眼 / 壁纸 / 通用 / 关于
│   ├── tray.html                 # 托盘速调面板，独立窗口（唯一 markup 来源）
│   ├── css/app.css               # 设计令牌 + 四风格样式
│   ├── js/bridge.js              # Bridge 抽象：真实后端探测 → 浏览器 mock 兜底
│   ├── js/state.js              # 配置读写 / 前端状态
│   ├── js/i18n.js               # 语言检测与产品名映射
│   ├── js/app.js                # 导航 / 滑块 / 色板 / 弹窗等交互
│   ├── js/vines.js               # 捐赠卡像素花藤数据
│   └── assets/                   # 引用素材（与根 assets 对齐，避免重复维护）
├── shared/contract/              # 框架中立的配置 / 命令 / 事件 / bridge 类型
├── app/                          # 仅壳分支：mygo/（Go WebView2）、tauri/（Tauri v2 骨架），不在 main
├── LightSwitch-Tauri原型.html    # 遗留单文件参考（非新源）
├── LICENSE                      # MIT 协议
├── CONTRIBUTING.md               # 贡献指南
├── assets/                       # 原型素材（图标、赞赏码面）
└── docs/screenshots/             # 画廊截图
```

## 协议

基于 MIT 协议开源，详见 [LICENSE](./LICENSE)。

## 仓库社交预览

`docs/social-preview.png`（1280×640）为备好的横幅图。GitHub 未提供社交预览图上传接口，需手动添加：**仓库 → Settings → General → Social preview → Upload an image**，选择 `docs/social-preview.png`。

仓库 topics 同样在 **Settings → Topics** 手动填写，建议标签：`eye-care`、`night-mode`、`blue-light-filter`、`light-dark-mode`、`windows`、`tray`、`tauri`、`prototype`。

## 支持

如果觉得随光有用：捐赠页 — https://donate.techisle.top/
