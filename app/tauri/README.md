# Tauri v2 轨壳（M4：双窗生命周期骨架 · 设置落盘 · 系统主题）

> Rust + Tauri v2 最小工程：两个独立 WebView 窗口加载共享前端 `../../shared/web/`。
> 前端只依赖契约桥 `window.LSBridge`；Tauri 专有调用收在本轨适配层 `src/main.rs`。
> 预载脚本在页面侧定义 `window.__huevibeBridge`（invoke 转 Tauri `core.invoke`，事件接 `event.listen`）；
> 壳内桥缺失时，`shared/web/js/bridge.js` 自动回退浏览器内存 mock。

## 窗口模型（M4 双窗）

成品为两个**独立窗口**，各自独立 WebView 实例、尺寸与位置，互不内嵌：

- **主窗** `index.html`：900×760，标题「随光 HueVibe」；设置 / 调度 / 护眼 / 壁纸 / 通用 / 关于。
- **托盘速调面板** `tray.html`：340×620，标题「随光 HueVibe · 速调」，`skip_taskbar` 不入任务栏；
  浅 / 深 / 自动速切、护眼快捷操作与「打开主窗口」「退出」。

生命周期（`setup` 内挂窗级事件）：

- 启动：两窗均 `visible(false)`，进程驻留，默认不开主窗、不弹面板。
- `app.openMainWindow`：收起面板，显示并聚焦主窗。
- `app.toggleTrayPanel`：切换面板显隐（显示则隐藏，隐藏则显示并聚焦）。
- 主窗关闭按钮（`CloseRequested`）：拦截 `prevent_close()` 后隐藏回托盘，不销毁窗口、不退出进程。
- 面板关闭按钮 / 失焦（`Focused(false)`）：隐藏面板并复位托盘态。
- `app.quit`：`app.exit(0)` 结束整个进程。

## 前置条件（本机实测）

- Rust 1.97.1；已安装两套工具链：`stable-x86_64-pc-windows-gnu`（默认）与
  `stable-x86_64-pc-windows-msvc`。**必须显式使用 msvc 工具链**，在 gnu 工具链上
  编译 msvc target 会在 `cc`/链接阶段报 `dlltool.exe` 未找到。
- VS2022 `cl.exe` / `link.exe` 14.44.35207 在位；rustc 经 VS 安装检测自动定位链接器。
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

> 实测基线（debug，mock 态）：产物 `target/debug/huevibe-tauri.exe` 约 12.6 MB；
> 启动后两窗均隐藏驻留，主窗 900×760、面板 340×620，标题分别为「随光 HueVibe」
> 「随光 HueVibe · 速调」。

## 设置持久化 / Settings persistence

- 配置落盘到 `%APPDATA%\HueVibe\config.json`（`APPDATA` 缺失时回退 `~/.huevibe/config.json`），
  identifier / 数据目录固定 HueVibe。
- 启动时读取落盘配置合并到默认值；文件缺失 / 损坏 / 字段类型不符均容忍，不阻塞启动；**未知键不进入模型**。
- 落盘只写 `settings.schema.json` 白名单字段（30 项）；写 `.tmp` 后原子 `Rename` 替换。
- `settings.save` / `settings.reset` 后立即落盘；写盘失败返回错误。前端启动经 `settings.get`
  回填已存配置。
- 落盘 / 合并 / 未知键隔离由 `src/main.rs` 内 `settings_persist_roundtrip` 单测覆盖（`cargo test`）。

## 已接真实链路 / Wired to the OS

- **系统主题深浅切换**：`appearance.apply` / `appearance.toggle` 经 `winreg` 读写注册表
  `HKCU\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize` 的
  `AppsUseLightTheme`、`SystemUsesLightTheme`（DWORD，1=浅色，0=深色）；写回后经
  `theme-changed`、`tray-quick-toggle` 事件回推前端，载荷对齐 `events.md`。
  `auto` 模式不强制写入，仅读回当前系统主题。
- **设置落盘**：见上节，跨进程保留用户配置。
- 单测 `theme_roundtrip`：浅色写回 1/1 → 深色写回 0/0 → 还原基线；`cargo test` 2 passed。

## 工程结构

- `Cargo.toml`：Rust 依赖（`tauri`、`serde`、`serde_json`、`winreg`）与 release 瘦身 profile
- `build.rs`：`tauri-build` 构建钩子
- `tauri.conf.json`：前端资源目录（`frontendDist = ../../shared/web`）、标识；
  `withGlobalTauri: true` 注入全局 `window.__TAURI__`；`windows: []`（双窗在 Rust 内建）
- `src/main.rs`：命令入口 `huevibe_invoke`、注册表主题、落盘持久化、双窗与事件适配

## 桥接边界

- **未接真实系统 API（保持占位，不伪造结果）**：色温 / 护眼、亮度、壁纸、休息提醒、挂起、
  自启、全局热键、更新检查与安装；其余能力本轮仍走 mock，不假接。
- 命令面其余分支（`schedule.now`、`wallpaper.*`、`startup.set`、`hotkey.status`、`update.*`、
  `eyecare.*`、`brightness.setTarget`、`break.config`、`suspend.*`）返回契约形状的占位结果，
  不伪造系统效果。

## 已知缺口（本轨如实标注，未伪造行为）

- **系统托盘 NotifyIcon 未注册**：本轮未加托盘图标与左键 / 右键菜单（避免引入 muda 托盘依赖离线风险），
  托盘点击唤起面板 / 主窗的入口尚未接线；`toggleTrayPanel` / `openMainWindow` 命令已就绪，等待托盘图标或热键触发。
- **单实例、全局热键、自启项写入、通知**仍为契约预留位，未实现。
- 主窗关闭回托盘、面板失焦隐藏已在本轨窗级事件中接线；第二条 WebView 与单消息循环的并发稳定性待后续实测。
- 与 Go 轨差异：本轨面板失焦隐藏走 `Focused(false)` 事件；Go 轨该项与托盘图标一并留待窗口焦点跟踪补齐。
  本轨主题读写用 `winreg` 依赖；Go 轨用 advapi32 syscall，两者操作同一注册表项，口径一致。

## 图标

- `icons/icon.ico` 为 16×16 纯色占位图标，由 `icons/make_icon.ps1` 重新生成；
  正式安装包图标待 M5 打包阶段补齐，当前 `bundle.active = false`。

## 备注

- 首次构建经 rsproxy.cn 稀疏索引拉取 Tauri v2 依赖；devUrl 不使用相对路径
  （tauri-build 会报「relative URL without a base」），仅以 `frontendDist` 指向共享前端。
- 早期卡点：在 gnu 工具链下编译 msvc target 报 `dlltool.exe` 未找到；切换到
  `+stable-x86_64-pc-windows-msvc` 工具链后链接通过。
