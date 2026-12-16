# MyGo 轨壳（M4：双窗生命周期骨架 · 设置落盘 · 系统主题）

> 目标框架为 Go + MyGo（`github.com/egoist/mygo`）。该 SDK 在本机被合规拦截，按阶段 2
> mandate 不直连重试；当前先用纯 Go 的 WebView2 绑定（`github.com/jchv/go-webview2`，无 CGO、
> 复用系统 WebView2 运行时）出可运行双窗。**MyGo 适配器待 SDK 可用后整体替换**，本目录
> 不编造任何 MyGo API 调用。

## 前置条件 / Prerequisites

- Go 1.27+（本机实测 `go1.27.5 windows/amd64`）
- Windows 已安装 WebView2 运行时（本机实测 158.0.4370.61）
- 前端共享层 `../../shared/web/` 与本目录同级，不复制前端资源

## 本地运行 / Run locally

```powershell
cd app/mygo
go run .
```

进程启动后**后台驻留，不开主窗、不弹面板**（两个 WebView2 窗口创建后即隐藏）。

## 窗口模型（M4 双窗）

成品为两个**独立窗口**，各自独立尺寸、位置与 WebView 实例，互不内嵌：

- **主窗** `index.html`：900×760，标题「随光 HueVibe」；设置 / 调度 / 护眼 / 壁纸 / 通用 / 关于。
- **托盘速调面板** `tray.html`：340×620，标题「随光 HueVibe · 速调」；浅 / 深 / 自动速切、
  护眼快捷操作与「打开主窗口」「退出」。

生命周期（`shell.go`）：

- 启动：两窗均隐藏，进程驻留消息循环。
- `app.openMainWindow`：收起面板，显示并聚焦主窗。
- `app.toggleTrayPanel`：切换面板显隐（显示则隐藏，隐藏则显示并聚焦）。
- 主窗 / 面板关闭按钮（`WM_CLOSE`）：**隐藏回托盘，不销毁窗口、不退出进程**；窗口过程被
  subclass 拦截，关闭消息不再走内部 `DestroyWindow → Terminate`。
- `app.quit`：销毁双窗并 `PostQuitMessage(0)`，结束进程。

命令行无界面入口（不经前端，直接执行，对齐 `commands.md` CLI 段）：

```powershell
go run . --apply light   # 写系统浅色（Apps/SystemUsesLightTheme = 1）
go run . --apply dark    # 写系统深色（= 0）
go run . --toggle        # 读当前主题并翻转
go run . --startup       # 占位：自启项 M4 接入，返回 not-implemented-m4
```

## 设置持久化 / Settings persistence

- 配置落盘到 `%APPDATA%\HueVibe\config.json`（`APPDATA` 缺失时回退 `~/.huevibe/config.json`），
  identifier / 数据目录固定 HueVibe。
- 启动时读取落盘配置合并到默认值；文件缺失 / 损坏 / 字段类型不符均容忍，不阻塞启动；**未知键不进入模型**。
- 落盘只写 `settings.schema.json` 白名单字段（31 项）；写 `.tmp` 后原子 `Rename` 替换。
- `settings.save` / `settings.reset` 后立即落盘；写盘失败返回错误。前端启动经 `settings.get`
  回填已存配置。
- 落盘 / 合并 / 未知键隔离由 `adapter_persist_test.go` 覆盖（`go test ./...`）。

## 构建产物 / Build

```powershell
go build -o huevibe-mygo.exe .
```

产物为单文件可执行程序；启动时从工作目录向上逐级查找 `shared/web/index.html`，兼容从仓库根
`go run ./app/mygo` 与直接运行可执行文件两种位置。

## 已接真实链路 / Wired to the OS

- **系统主题深浅切换**：`appearance.apply` / `appearance.toggle` 读写注册表
  `HKCU\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize` 的
  `AppsUseLightTheme`、`SystemUsesLightTheme`（DWORD，1=浅色，0=深色）；
  写回后经 `theme-changed`、`tray-quick-toggle` 事件回推前端，载荷对齐 `events.md`。
- `auto` 模式不强制写入，仅读回当前系统主题。
- **设置落盘**：见上节，跨进程保留用户配置。

## 桥接边界

- 页面加载后注入 `window.__huevibeBridge`，命令经绑定函数 `__huevibeInvoke` 往返；
  若壳内桥缺失，`shared/web/js/bridge.js` 自动回退浏览器内存 mock。
- **未接真实系统 API（保持占位，不伪造结果）**：色温 / 护眼、亮度、壁纸、休息提醒、挂起、
  自启、全局热键、更新检查与安装。其余能力本轮仍走 mock，不假接。

## 已知缺口（本轨如实标注，未伪造行为）

- **系统托盘 NotifyIcon 未注册**：纯 go-webview2 未封装托盘图标与左键 / 右键菜单，托盘点击
  唤起面板 / 主窗的入口尚未接线；当前 `toggleTrayPanel` / `openMainWindow` 命令已就绪，等待托盘
  图标或热键触发。
- **面板失焦自动隐藏**待窗口焦点跟踪补齐。
- **双 WebView2 实例共用单主线程消息循环**：第二条 WV2 实例的命令回调队列在当前单循环模型下
  可能 stall（服务端命令已执行，前端 promise 可能 pending）；待 MyGo 框架或独立消息循环替换。
- 单实例、全局热键、自启项写入、通知仍为契约预留位。

## 待替换清单（MyGo 适配器落地时）

- 窗口创建 / WebView2 加载：`mygo.NewWindow(WindowOptions)`
- 命令绑定：`mygo.Bind(service)` 替换 `__huevibeInvoke` 反射分发
- 事件：MyGo Event 订阅替换页面侧 `__huevibeEmit` 派发
- 托盘 / 全局热键 / 单实例 / 自启 / 通知：按 `shared/contract/commands.md` 逐步接入
