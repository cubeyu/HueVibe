# Tauri v2 轨壳（M1 骨架）

> Rust + Tauri v2 最小工程：窗口加载主窗 `../../shared/web/index.html`，标题「随光 HueVibe」。
> 前端只依赖契约桥 `window.LSBridge`，Tauri 专有调用收在本轨适配层（`src/main.rs`）。

## 窗口模型（目标口径，M4 落地）

成品为两个**独立窗口**：主窗 `index.html`（设置 / 调度 / 护眼 / 壁纸 / 通用 / 关于）与托盘速调面板 `tray.html`（点托盘 / 热键弹出，含速切、护眼快捷操作、「打开主窗口」「退出」，失焦或再点托盘关闭）；两窗独立尺寸、位置与生命周期，互不内嵌；启动后台驻留托盘，默认不开窗。托盘卡 markup 只维护在 `tray.html`，`index.html` 不拷贝。**当前 M1/M2 骨架仍为单 WebView 单窗**，托盘驻留、面板弹出、唤起主窗、失焦关闭与双窗生命周期为预留占位，待 M4 按契约实现。

## 前置条件（本机实测）

- Rust 1.97.1；已安装两套工具链：`stable-x86_64-pc-windows-gnu`（默认）与
  `stable-x86_64-pc-windows-msvc`。**必须显式使用 msvc 工具链**，在 gnu 工具链上
  编译 msvc target 会在 `cc`/链接阶段报 `dlltool.exe` 未找到。
- VS2022 `cl.exe` / `link.exe` 14.44.35207 在位；rustc 经 VS 安装检测自动定位链接器，
  无需手动把 `link.exe` 加入 `PATH`。
- WebView2 运行时 158.0.4370.61
- Node 22.23.2 / pnpm 12.29.0（Tauri CLI 经 `pnpm dlx @tauri-apps/cli` 调用，无需全局安装）

## 本地运行

```powershell
cd app/tauri
cargo +stable-x86_64-pc-windows-msvc run
```

或经 Tauri CLI：

```powershell
pnpm dlx @tauri-apps/cli dev -- --target x86_64-pc-windows-msvc
```

> 实测基线（debug，mock 态）：产物 `target/debug/huevibe-tauri.exe` 约 12.4 MB；
> 窗口可起、标题「随光 HueVibe」、共享前端正常加载。

## 工程结构

- `Cargo.toml`：Rust 依赖与 release 瘦身 profile
- `build.rs`：`tauri-build` 构建钩子
- `tauri.conf.json`：窗口 / 前端资源目录（`frontendDist = ../../shared/web`）/ 标识
- `src/main.rs`：命令入口 `huevibe_invoke` + 桥预载注入；M1 命令分发为占位

## 桥接边界

- 预载脚本在页面侧定义 `window.__huevibeBridge`，invoke 转调 Tauri `core.invoke`；
  壳内桥缺失时，`shared/web/js/bridge.js` 自动回退浏览器内存 mock。
- M2 真实主题链路（Windows 注册表深浅切换）先在 Go 轨落地；本轨尚未接入，主题深浅、
  色温、亮度、壁纸、休息提醒、挂起、自启、热键、更新均为占位，返回
  `{ ok: false, reason: "not-implemented-m1" }`，不伪造系统效果。
- 托盘、单实例、全局热键、事件广播（`listen/emit`）、双窗生命周期（托盘驻留 / 面板弹出 / 唤起主窗 / 失焦关闭）为契约预留位，未实现。

## 图标

- `icons/icon.ico` 为 16×16 纯色占位图标，由 `icons/make_icon.ps1` 重新生成；
  正式安装包图标待 M5 打包阶段补齐，当前 `bundle.active = false`。

## 备注

- 首次构建经 rsproxy.cn 稀疏索引拉取 Tauri v2 依赖；devUrl 不使用相对路径
  （tauri-build 会报「relative URL without a base」），仅以 `frontendDist` 指向共享前端。
- 早期卡点：在 gnu 工具链下编译 msvc target 报 `dlltool.exe` 未找到；切换到
  `+stable-x86_64-pc-windows-msvc` 工具链后链接通过。
