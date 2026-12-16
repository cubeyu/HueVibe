# MyGo 轨壳（M2：首条真实链路 · 系统主题）

> 目标框架为 Go + MyGo（`github.com/egoist/mygo`）。该 SDK 在本机被合规拦截，按阶段 2
> mandate 不直连重试；当前先用纯 Go 的 WebView2 绑定（`github.com/jchv/go-webview2`，无 CGO、
> 复用系统 WebView2 运行时）出可运行窗口。**MyGo 适配器待 SDK 可用后整体替换**，本目录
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

窗口标题「随光 HueVibe」，加载主窗 `shared/web/index.html`。

## 窗口模型（目标口径，M4 落地）

成品为两个**独立窗口**，各自有独立尺寸、位置与生命周期，互不内嵌：

- **主窗** `index.html`：设置 / 调度 / 护眼 / 壁纸 / 通用 / 关于；仅从托盘面板「打开主窗口」、快捷方式或热键唤起。
- **托盘速调面板** `tray.html`：点托盘图标或热键弹出，含浅 / 深 / 自动速切、护眼快捷操作与「打开主窗口」「退出」；失焦或再点托盘关闭。

启动后后台驻留托盘，默认不开主窗、不弹面板。托盘卡 markup 只维护在 `tray.html`，`index.html` 不再拷贝。**当前 M1/M2 骨架仍为单 WebView 单窗**，托盘驻留、面板弹出、面板唤起主窗、失焦关闭与双窗独立生命周期属预留占位，待 M4 系统集成阶段按契约实现。

命令行无界面入口（不经前端，直接执行，对齐 `commands.md` CLI 段）：

```powershell
go run . --apply light   # 写系统浅色（Apps/SystemUsesLightTheme = 1）
go run . --apply dark    # 写系统深色（= 0）
go run . --toggle        # 读当前主题并翻转
go run . --startup       # 占位：自启项 M4 接入，返回 not-implemented-m4
```

## 构建产物 / Build

```powershell
go build -o huevibe-mygo.exe .
```

产物为单文件可执行程序；启动时从工作目录向上逐级查找 `shared/web/index.html`，兼容从仓库根
`go run ./app/mygo` 与直接运行可执行文件两种位置。

## M2 原型基线（mock 态，debug 构建，本机实测）

| 指标 | 数值 | 说明 |
|---|---|---|
| 产物体积 | 约 4.95 MB（4,945,408 字节） | `go build` 未strip；release 构建待 M5 打包 |
| 标题出现耗时 | 约 796 ms | 进程启动到主窗标题可读；非首屏可交互时间 |
| 驻留内存（WS） | 约 34.6–35.7 MB | 含 WebView2 运行时子进程占用口径，原型基线 |
| 响应状态 | Responding=True | 窗口消息循环正常 |

> 以上为原型基线（mock 态），不代表发布版指标；发布前在 M5 打包阶段统一复测。

## 已接真实链路 / Wired to the OS

- **系统主题深浅切换**：`appearance.apply` / `appearance.toggle` 读写注册表
  `HKCU\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize` 的
  `AppsUseLightTheme`、`SystemUsesLightTheme`（DWORD，1=浅色，0=深色）；
  写回后经 `theme-changed`、`tray-quick-toggle` 事件回推前端，载荷对齐 `events.md`。
- `auto` 模式不强制写入，仅读回当前系统主题。

## 桥接边界

- 页面加载后注入 `window.__huevibeBridge`，命令经绑定函数 `__huevibeInvoke` 往返；
  若壳内桥缺失，`shared/web/js/bridge.js` 自动回退浏览器内存 mock。
- **未接真实系统 API（保持占位，不伪造结果）**：色温/护眼、亮度、壁纸、休息提醒、挂起、
  自启、全局热键、更新检查与安装。配置读写在内存中镜像 `settings.schema.json` 默认值，
  未落盘持久化。
- 托盘、单实例、全局热键、事件广播、双窗生命周期（托盘驻留 / 面板弹出 / 唤起主窗 / 失焦关闭）为契约预留位，未实现。

## 待替换清单（MyGo 适配器落地时）

- 窗口创建 / WebView2 加载：`mygo.NewWindow(WindowOptions)`
- 命令绑定：`mygo.Bind(service)` 替换 `__huevibeInvoke` 反射分发
- 事件：MyGo Event 订阅替换页面侧 `__huevibeEmit` 派发
- 托盘 / 全局热键 / 单实例 / 自启 / 通知：按 `shared/contract/commands.md` 逐步接入
