# Tauri v2 轨壳（M1 骨架）

> Rust + Tauri v2 最小工程：窗口加载共享前端 `../../shared/web/index.html`，标题「随光 HueVibe」。
> 前端只依赖契约桥 `window.LSBridge`，Tauri 专有调用收在本轨适配层（`src/main.rs`）。

## 前置条件（本机实测）

- Rust 1.97.1；已补装 target `x86_64-pc-windows-msvc`（默认 host 工具链为 `x86_64-pc-windows-gnu`，构建时显式指定 msvc target）
- VS2022 `cl.exe` / `link.exe` 14.44.35207 在位
- WebView2 运行时 158.0.4370.61
- Node 22.23.2 / pnpm 12.29.0（Tauri CLI 经 `pnpm dlx @tauri-apps/cli` 调用，无需全局安装）

## 本地运行（工具链齐备后）

```powershell
cd app/tauri
cargo run --target x86_64-pc-windows-msvc
```

或经 Tauri CLI：

```powershell
pnpm dlx @tauri-apps/cli dev -- --target x86_64-pc-windows-msvc
```

## 工程结构

- `Cargo.toml`：Rust 依赖与 release 瘦身 profile
- `build.rs`：`tauri-build` 构建钩子
- `tauri.conf.json`：窗口 / 前端资源目录（`frontendDist = ../../shared/web`）/ 标识
- `src/main.rs`：命令入口 `huevibe_invoke` + 桥预载注入；M1 命令分发为占位

## 桥接边界

- 预载脚本在页面侧定义 `window.__huevibeBridge`，invoke 转调 Tauri `core.invoke`；
  壳内桥缺失时，`shared/web/js/bridge.js` 自动回退浏览器内存 mock。
- M1 未接真实系统 API：主题深浅、色温、亮度、壁纸、休息提醒、挂起、自启、热键、更新
  均为占位，返回 `{ ok: false, reason: "not-implemented-m1" }`，不伪造系统效果。
- 托盘、单实例、全局热键、事件广播（`listen/emit`）为契约预留位，M1 未实现。

## 已知卡点

- 首次构建需拉取 Tauri v2 依赖（crates.io）；若链接器找不到 `link.exe`，需在 VS2022
  开发者命令行环境下构建，或确认 `PATH` 含 MSVC 链接器。
- 安装包图标（`icons/`）待 M5 打包阶段补齐；当前 `bundle.active = false`。
